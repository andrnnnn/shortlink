use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::Link;

#[model]
pub struct LinkClick {
    pub id: u64,
    pub link_id: u64,
    pub referrer: Option<String>,
    #[default]
    pub device_type: String,
    pub browser: Option<String>,
    pub os: Option<String>,
    pub clicked_at: Timestamp,

    #[belongs_to]
    pub link: BelongsTo<Link>,
}
