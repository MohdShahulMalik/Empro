use serde::{Serialize, Deserialize};
use surrealdb::types::{SurrealValue, Value};

#[derive(Clone, Serialize, Deserialize, Debug, SurrealValue)]
pub struct Name {
    pub first_name: String,
    pub last_name: String,
}

#[derive(Serialize, Debug)]
pub struct Count {
    pub count: i64,
}

/// Serialize a payload for `CREATE`/`MERGE`, dropping keys whose value is
/// absent (`None`), so partial updates don't overwrite existing record
/// fields with NONE.
pub fn present_fields<T: SurrealValue>(data: T) -> Value {
    match data.into_value() {
        Value::Object(mut obj) => {
            obj.retain(|_, value| !matches!(value, Value::None));
            Value::Object(obj)
        }
        other => other,
    }
}
