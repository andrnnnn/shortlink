use laravel::hash::{self, Password};
use laravel::inertia::{self, HttpResponse, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::jobs::RecordLinkClick;
use crate::models::Link;

#[laravel::input]
#[validate(anyone)]
pub struct UnlockLinkInput {
    #[validate(required)]
    pub password: Password,
}

pub async fn show(Params(slug): Params<String>, request: Request) -> laravel::Result<Response> {
    let link = Link::query()
        .filter(Link::slug.eq(&slug))
        .first()
        .await?
        .or_abort(404)?;

    if !link.is_active || link.is_expired() {
        return Ok(inertia::render(
            "Links/Unavailable",
            props! {
                slug => &link.slug,
                expired => link.is_expired(),
            },
        )
        .into_response());
    }

    if link.is_password_protected() {
        return Ok(inertia::render(
            "Links/Password",
            props! {
                slug => &link.slug,
                title => &link.title,
            },
        )
        .into_response());
    }

    RecordLinkClick {
        link_id: link.id,
        referrer: request.header("referer").map(str::to_owned),
        user_agent: request.header("user-agent").map(str::to_owned),
        clicked_at: laravel::now().timestamp(),
    }
    .dispatch()
    .await?;

    Ok(Redirect::to(&link.target_url).into_response())
}

pub async fn unlock(
    Params(slug): Params<String>,
    Valid(input): Valid<UnlockLinkInput>,
) -> laravel::Result<HttpResponse> {
    let link = Link::query()
        .filter(Link::slug.eq(&slug))
        .first()
        .await?
        .or_abort(404)?;

    if !link.is_active || link.is_expired() {
        return Err(laravel::abort(410));
    }

    if let Some(password_hash) = &link.password_hash {
        if !hash::check(&input.password, password_hash).await {
            invalid!(password => "Kata sandi salah.");
        }
    }

    RecordLinkClick {
        link_id: link.id,
        referrer: None,
        user_agent: None,
        clicked_at: laravel::now().timestamp(),
    }
    .dispatch()
    .await?;

    inertia::location(&link.target_url)
}
