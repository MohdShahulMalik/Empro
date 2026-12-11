//! In-memory cache for read endpoints.
//!
//! Every GET used to cost a full round trip to the (remote) SurrealDB
//! instance, and the frontend re-fetches on every page mount, so revisiting
//! a page meant waiting on the database again. List/count responses are
//! cached here and invalidated by every successful mutation, so reads only
//! hit the database on a cold cache. The TTL is a backstop against changes
//! made directly in the database bypassing this API.

use std::sync::Mutex;
use std::time::{Duration, Instant};

use crate::models::{emp::Employee, policy::Policy};

const TTL: Duration = Duration::from_secs(120);

pub struct Cache<T> {
    inner: Mutex<Option<(Instant, T)>>,
}

impl<T> Cache<T> {
    const fn new() -> Self {
        Self {
            inner: Mutex::new(None),
        }
    }
}

impl<T: Clone> Cache<T> {
    pub fn get(&self) -> Option<T> {
        let guard = self.inner.lock().ok()?;
        let (at, value) = guard.as_ref()?;
        (at.elapsed() < TTL).then(|| value.clone())
    }

    pub fn set(&self, value: T) {
        if let Ok(mut guard) = self.inner.lock() {
            *guard = Some((Instant::now(), value));
        }
    }

    pub fn invalidate(&self) {
        if let Ok(mut guard) = self.inner.lock() {
            *guard = None;
        }
    }
}

pub static EMPLOYEES: Cache<Vec<Employee>> = Cache::new();
pub static EMPLOYEE_COUNT: Cache<i64> = Cache::new();
pub static POLICIES: Cache<Vec<Policy>> = Cache::new();
pub static POLICY_COUNT: Cache<i64> = Cache::new();
