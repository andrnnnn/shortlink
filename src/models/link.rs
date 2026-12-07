use laravel::auth::{Access, policy};
use laravel::hash::PasswordHash;
use laravel::model::{BelongsTo, HasMany, model};
use laravel::time::Timestamp;

use crate::models::{LinkClick, User};

#[model]
pub struct Link {
    pub id: u64,
    pub user_id: u64,
    pub slug: String,
    pub target_url: String,
    pub title: Option<String>,
    #[serde(skip)]
    pub password_hash: Option<PasswordHash>,
    pub expires_at: Option<Timestamp>,
    #[default]
    pub is_active: bool,
    #[default]
    pub clicks_count: i64,
    pub last_clicked_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
    #[has_many]
    pub clicks: HasMany<LinkClick>,
}

impl Link {
    pub fn is_expired(&self) -> bool {
        self.expires_at
            .is_some_and(|expires_at| expires_at <= laravel::now().timestamp())
    }

    pub fn is_password_protected(&self) -> bool {
        self.password_hash.is_some()
    }
}

pub struct LinkPolicy;

#[policy]
impl LinkPolicy {
    pub fn view(user: &User, link: &Link) -> Access {
        Self::owns(user, link)
    }

    pub fn update(user: &User, link: &Link) -> Access {
        Self::owns(user, link)
    }

    pub fn delete(user: &User, link: &Link) -> Access {
        Self::owns(user, link)
    }
}

impl LinkPolicy {
    fn owns(user: &User, link: &Link) -> Access {
        if user.id == link.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
