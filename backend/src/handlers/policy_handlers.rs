use actix_web::{web, HttpResponse};
use crate::{
    cache::{POLICIES, POLICY_COUNT},
    database::initialize::get_db,
    error::AppError,
    models::{emp::Employee, policy::{Policy, PolicyData, PolicyId, PolicyUpdateData}, utils::{Count, present_fields}},
};

fn validate_policy_data(data: &PolicyData, require_all: bool) -> Result<(), AppError> {
    let invalid = |field: &str| AppError::IncorrectDataFormat(format!("{field} must not be empty"));

    let require = |value: &Option<String>, field: &str| -> Result<(), AppError> {
        match value {
            Some(v) if !v.trim().is_empty() => Ok(()),
            _ => Err(invalid(field)),
        }
    };

    if require_all {
        if data.name.is_none() {
            return Err(invalid("name"));
        }
        require(&data.plan, "plan")?;
        require(&data.status, "status")?;
        require(&data.effective_date, "effective_date")?;
    }

    // Names are always stored as a first/last pair: never allow either half to be blank.
    if let Some(name) = &data.name {
        if name.first_name.trim().is_empty() || name.last_name.trim().is_empty() {
            return Err(invalid("name"));
        }
    }

    Ok(())
}

fn validate_policy_update(data: &PolicyUpdateData) -> Result<(), AppError> {
    let invalid = |field: &str| AppError::IncorrectDataFormat(format!("{field} must not be empty"));

    for (value, field) in [
        (&data.plan, "plan"),
        (&data.status, "status"),
        (&data.effective_date, "effective_date"),
    ] {
        if let Some(v) = value {
            if v.trim().is_empty() {
                return Err(invalid(field));
            }
        }
    }

    if let Some(name) = &data.name {
        if name.first_name.trim().is_empty() || name.last_name.trim().is_empty() {
            return Err(invalid("name"));
        }
    }

    Ok(())
}

async fn employee_exists(db: &surrealdb::Surreal<surrealdb::engine::remote::ws::Client>, employee_id: i32) -> Result<bool, AppError> {
    let mut response = db
        .query("SELECT * FROM employees WHERE employee_id = $employee_id LIMIT 1;")
        .bind(("employee_id", employee_id))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;
    let employee: Option<Employee> = response
        .take(0)
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;
    Ok(employee.is_some())
}

pub async fn add_policy(policy: web::Json<PolicyData>) -> Result<HttpResponse, AppError> {
    let policy_data: PolicyData = policy.into_inner();
    validate_policy_data(&policy_data, true)?;
    let db = get_db();

    if !employee_exists(db, policy_data.employee_id).await? {
        return Err(AppError::IncorrectDataFormat(
            "employee_id does not reference an existing employee".to_string(),
        ));
    }

    let policy_option: Option<Policy> = db.create("policies")
        .content(present_fields(policy_data))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;
    let policy_record = policy_option.ok_or(AppError::NotExists)?;
    POLICIES.invalidate();
    POLICY_COUNT.invalidate();
    let policy_id = PolicyId { id: policy_record.id };

    Ok(HttpResponse::Created().json(policy_id))
}

pub async fn delete_policy(id: web::Path<String>) -> Result<HttpResponse, AppError> {
    let record_id = id.into_inner();
    let db = get_db();
    let deleted: Option<Policy> = db.delete(("policies", record_id))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    if deleted.is_none() {
        return Err(AppError::NotExists);
    }

    POLICIES.invalidate();
    POLICY_COUNT.invalidate();

    Ok(HttpResponse::Ok().body("Policy Deleted successfully"))
}

pub async fn get_policy() -> Result<HttpResponse, AppError> {
    if let Some(cached) = POLICIES.get() {
        return Ok(HttpResponse::Ok().json(cached));
    }

    let db = get_db();

    let policy_records: Vec<Policy> = db.select("policies")
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    POLICIES.set(policy_records.clone());

    Ok(HttpResponse::Ok().json(policy_records))
}

pub async fn get_policy_no() -> Result<HttpResponse, AppError>{
    if let Some(count) = POLICY_COUNT.get() {
        return Ok(HttpResponse::Ok().json(Count { count }));
    }

    let db = get_db();
    let mut response = db.query("SELECT count() FROM policies GROUP ALL")
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    let count: Option<i64> = response.take("count")
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    let count = count.unwrap_or(0);
    POLICY_COUNT.set(count);

    Ok(HttpResponse::Ok().json(Count { count }))
}

pub async fn update_policy(policy: web::Json<PolicyUpdateData>, id: web::Path<String>) -> Result<HttpResponse, AppError> {
    let new_policy: PolicyUpdateData = policy.into_inner();
    validate_policy_update(&new_policy)?;
    let record_id = id.into_inner();

    let db = get_db();
    if let Some(employee_id) = new_policy.employee_id && !employee_exists(db, employee_id).await? {
        return Err(AppError::IncorrectDataFormat(
            "employee_id does not reference an existing employee".to_string(),
        ));
    }
    let updated: Option<Policy> = db.update(("policies", record_id))
        .merge(present_fields(new_policy))
        .await
        .map_err(|e| AppError::DatabaseError(Box::new(e)))?;

    if updated.is_none() {
        return Err(AppError::NotExists);
    }

    POLICIES.invalidate();

    Ok(HttpResponse::Ok().body("Successfully updated the policy"))
}
