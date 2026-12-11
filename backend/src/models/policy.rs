use serde::{Deserialize, Serialize};
use surrealdb::types::{RecordId, SurrealValue};

use crate::models::utils::Name;

#[derive(Debug, Serialize)]
pub struct PolicyId {
    pub id: RecordId,
}

#[derive(Clone, Serialize, Deserialize, Debug, SurrealValue)]
pub struct Policy {
    pub id: RecordId,
    pub employee_id: i32,
    pub name: Name,
    pub plan: String,
    pub status: String,
    pub effective_date: String,
}

#[derive(Serialize, Deserialize, Debug, SurrealValue)]
pub struct PolicyData {
    pub id: RecordId,
    pub employee_id: i32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<Name>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub plan: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub effective_date: Option<String>,
}

// Partial payload for PATCH /policies/{id}: every field is optional.
#[derive(Serialize, Deserialize, Debug, SurrealValue)]
pub struct PolicyUpdateData {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub id: Option<RecordId>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub employee_id: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<Name>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub plan: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub effective_date: Option<String>,
}
