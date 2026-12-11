use actix_web::{web, HttpResponse};
use rand::Rng;
use crate::{
    cache::{EMPLOYEE_COUNT, EMPLOYEES, POLICIES, POLICY_COUNT},
    database::initialize::get_db,
    error::AppError,
    models::{emp::{Employee, EmployeeData, EmployeeId}, utils::{Count, present_fields}},
};

/// Generate a random, positive integer id that is not already used by another
/// employee. The database also enforces uniqueness with an index.
async fn generate_employee_id(
    db: &surrealdb::Surreal<surrealdb::engine::remote::ws::Client>,
) -> Result<i32, AppError> {
    let mut rng = rand::rng();
    for _ in 0..100 {
        let candidate: i32 = rng.random_range(1_000_000..=999_999_999);
        let mut response = db
            .query("SELECT employee_id FROM employees WHERE employee_id = $employee_id LIMIT 1;")
            .bind(("employee_id", candidate))
            .await
            .map_err(|e| AppError::DatabaseError(Box::new(e)))?;
        let existing: Option<i32> = response
            .take((0, "employee_id"))
            .map_err(|e| AppError::DatabaseError(Box::new(e)))?;
        if existing.is_none() {
            return Ok(candidate);
        }
    }
    Err(AppError::Internal)
}

fn validate_employee_data(data: &EmployeeData, require_all: bool) -> Result<(), AppError> {
    let invalid = |field: &str| AppError::IncorrectDataFormat(format!("{field} must not be empty"));

    if require_all {
        if data.name.is_none() {
            return Err(invalid("name"));
        }
        match &data.email {
            Some(email) => {
                let email = email.trim();
                if email.is_empty() || !email.contains('@') {
                    return Err(AppError::IncorrectDataFormat("email must be a valid address".to_string()));
                }
            }
            None => return Err(invalid("email")),
        }
        match &data.role {
            Some(role) if !role.trim().is_empty() => {}
            _ => return Err(invalid("role")),
        }
    }

    // When fields are present they must carry meaningful values.
    if let Some(email) = &data.email {
        let email = email.trim();
        if email.is_empty() || !email.contains('@') {
            return Err(AppError::IncorrectDataFormat("email must be a valid address".to_string()));
        }
    }
    if let Some(role) = &data.role {
        if role.trim().is_empty() {
            return Err(invalid("role"));
        }
    }

    // Names are always stored as a first/last pair: never allow either half to be blank.
    if let Some(name) = &data.name {
        if name.first_name.trim().is_empty() || name.last_name.trim().is_empty() {
            return Err(invalid("name"));
        }
    }

    Ok(())
}

fn is_duplicate_email(err: &surrealdb::Error) -> bool {
    let msg = err.to_string().to_lowercase();
    msg.contains("unique") || msg.contains("duplicate")
}

pub async fn add_emp(emp: web::Json<EmployeeData>) -> Result<HttpResponse, AppError> {
    let mut emp_data: EmployeeData = emp.into_inner();
    validate_employee_data(&emp_data, true)?;
    let db = get_db();

    // Random, human-friendly integer id that is independent of the
    // SurrealDB record id.
    emp_data.employee_id = Some(generate_employee_id(db).await?);

    let emp_record_option: Option<Employee> = db.create("employees")
        .content(present_fields(emp_data))
        .await
        .map_err(|e| {
            if is_duplicate_email(&e) {
                AppError::IncorrectDataFormat("email already exists".to_string())
            } else {
                AppError::DatabaseError(Box::new(e))
            }
        })?;
    let emp_record = emp_record_option.ok_or(AppError::NotExists)?;
    EMPLOYEES.invalidate();
    EMPLOYEE_COUNT.invalidate();
    let emp_id = EmployeeId { id: emp_record.id, employee_id: emp_record.employee_id };

    Ok(HttpResponse::Created().json(emp_id))
}

pub async fn delete_emp(id: web::Path<String>) -> Result<HttpResponse, AppError> {
    let record_id = id.into_inner();
    let db = get_db();

    let existing: Option<Employee> = db
        .select(("employees", record_id.clone()))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;
    let Some(employee) = existing else {
        return Err(AppError::NotExists);
    };

    // Cascade: remove policies that reference the deleted employee so the
    // database is never left with dangling employee_id references.
    db.query("DELETE policies WHERE employee_id = $employee_id")
        .bind(("employee_id", employee.employee_id))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    let deleted: Option<Employee> = db.delete(("employees", record_id))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    if deleted.is_none() {
        return Err(AppError::NotExists);
    }

    // The cascade above also removed this employee's policies.
    EMPLOYEES.invalidate();
    EMPLOYEE_COUNT.invalidate();
    POLICIES.invalidate();
    POLICY_COUNT.invalidate();

    Ok(HttpResponse::Ok().body("Employee and associated policies deleted successfully"))
}

pub async fn get_emp() -> Result<HttpResponse, AppError> {
    if let Some(cached) = EMPLOYEES.get() {
        return Ok(HttpResponse::Ok().json(cached));
    }

    let db = get_db();

    let emp_records: Vec<Employee> = db.select("employees")
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    EMPLOYEES.set(emp_records.clone());

    Ok(HttpResponse::Ok().json(emp_records))
}

pub async fn get_emp_no() -> Result<HttpResponse, AppError>{
    if let Some(count) = EMPLOYEE_COUNT.get() {
        return Ok(HttpResponse::Ok().json(Count { count }));
    }

    let db = get_db();
    let mut response = db.query("SELECT count() FROM employees GROUP ALL")
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    let count: Option<i64> = response.take("count")
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    let count = count.unwrap_or(0);
    EMPLOYEE_COUNT.set(count);

    Ok(HttpResponse::Ok().json(Count { count }))
}

pub async fn update_emp(emp: web::Json<EmployeeData>, id: web::Path<String>) -> Result<HttpResponse, AppError> {
    let mut new_emp: EmployeeData = emp.into_inner();
    // The integer employee id is immutable once assigned.
    new_emp.employee_id = None;
    validate_employee_data(&new_emp, false)?;
    let record_id = id.into_inner();

    let db = get_db();
    let updated: Option<Employee> = db.update(("employees", record_id))
        .merge(present_fields(new_emp))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    if updated.is_none() {
        return Err(AppError::NotExists);
    }

    EMPLOYEES.invalidate();

    Ok(HttpResponse::Ok().body("Successfully updated the employee"))
}
