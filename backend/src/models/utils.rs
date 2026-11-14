use serde::{Serialize, Deserialize};
use surrealdb::types::SurrealValue;

#[derive(Serialize, Deserialize, Debug, SurrealValue)]
pub struct Name {
    pub first_name: String,
    pub last_name: String,
}

#[derive(Serialize, Debug)]
pub struct Count {
    pub count: i64,
}
