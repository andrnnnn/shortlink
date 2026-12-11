use std::collections::{BTreeMap, HashMap};
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};

use laravel::db;
use laravel::hash::{self, Password, PasswordHash};
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::str;
use laravel::time::Timestamp;
use laravel::validation::{Field, RuleError, ValidationRule, invalid};
use serde::Serialize;

use crate::models::{Link, LinkClick, LinkPolicy, User};

const RESERVED_SLUGS: &[&str] = &[
    "login",
    "register",
    "logout",
    "links",
    "api",
    "up",
    "broadcasting",
    "_workflow",
];

#[derive(Serialize)]
pub struct LinkItem {
    pub id: u64,
    pub slug: String,
    pub short_url: String,
    pub target_url: String,
    pub title: Option<String>,
    pub has_password: bool,
    pub is_active: bool,
    pub is_expired: bool,
    pub expires_at: Option<Timestamp>,
    pub clicks_count: i64,
    pub last_clicked_at: Option<Timestamp>,
    pub created_at: Timestamp,
}

impl LinkItem {
    fn from_link(link: &Link, base_url: &str) -> Self {
        let base = base_url.trim_end_matches('/');
        Self {
            id: link.id,
            slug: link.slug.clone(),
            short_url: format!("{base}/{}", link.slug),
            target_url: link.target_url.clone(),
            title: link.title.clone(),
            has_password: link.is_password_protected(),
            is_active: link.is_active,
            is_expired: link.is_expired(),
            expires_at: link.expires_at,
            clicks_count: link.clicks_count,
            last_clicked_at: link.last_clicked_at,
            created_at: link.created_at,
        }
    }
}

#[derive(Serialize)]
pub struct BreakdownItem {
    pub label: String,
    pub count: u64,
}

#[derive(Serialize)]
pub struct DailyPoint {
    pub date: String,
    pub clicks: u64,
}

pub struct SafeTargetUrl;

impl ValidationRule for SafeTargetUrl {
    async fn validate(&self, field: &Field<'_>) -> Result<(), RuleError> {
        let Some(raw) = field.value.and_then(|value| value.as_str()) else {
            return Ok(());
        };

        let app_url = laravel::config().app.url.clone();
        if let Err(message) = validate_safe_target_url(raw, Some(&app_url)) {
            return Err(field.reject(message));
        }

        Ok(())
    }
}

#[laravel::input]
#[validate(authenticated)]
pub struct StoreLinkInput {
    #[validate(bail, required, url, SafeTargetUrl)]
    pub target_url: String,
    #[validate(max_length(64))]
    pub slug: Option<String>,
    #[validate(max_length(160))]
    pub title: Option<String>,
    pub password: Option<Password>,
    pub expires_at: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateLinkInput {
    #[validate(bail, required, url, SafeTargetUrl)]
    pub target_url: String,
    #[validate(required, max_length(64))]
    pub slug: String,
    #[validate(max_length(160))]
    pub title: Option<String>,
    #[serde(default = "default_true")]
    pub is_active: bool,
    pub password: Option<Password>,
    #[serde(default)]
    pub remove_password: bool,
    pub expires_at: Option<String>,
}

fn default_true() -> bool {
    true
}

#[laravel::auth::page(home)]
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let base_url = laravel::config().app.url.clone();
    let raw_links = user
        .links()
        .order_by(Link::created_at.desc())
        .order_by(Link::id.desc())
        .get()
        .await?;

    let total_links = raw_links.len();
    let total_clicks: i64 = raw_links.iter().map(|link| link.clicks_count).sum();
    let active_links = raw_links
        .iter()
        .filter(|link| link.is_active && !link.is_expired())
        .count();

    let links: Vec<LinkItem> = raw_links
        .iter()
        .map(|link| LinkItem::from_link(link, &base_url))
        .collect();

    Ok(inertia::render(
        "Links/Index",
        props! {
            links,
            stats => serde_json::json!({
                "total_links": total_links,
                "total_clicks": total_clicks,
                "active_links": active_links,
            }),
        },
    ))
}

pub async fn show(Authenticated(user): Authenticated<User>, link: Link) -> laravel::Result<Page> {
    user.authorize(LinkPolicy::view, &link).await?;

    let base_url = laravel::config().app.url.clone();
    let clicks = link
        .clicks()
        .order_by(LinkClick::clicked_at.desc())
        .limit(1000)
        .get()
        .await?;

    let daily = aggregate_daily(&clicks);
    let referrers = aggregate_field(&clicks, |c| c.referrer.as_deref().unwrap_or("Direct"));
    let devices = aggregate_field(&clicks, |c| c.device_type.as_str());
    let browsers = aggregate_field(&clicks, |c| c.browser.as_deref().unwrap_or("Lainnya"));
    let operating_systems = aggregate_field(&clicks, |c| c.os.as_deref().unwrap_or("Lainnya"));

    Ok(inertia::render(
        "Links/Show",
        props! {
            link => LinkItem::from_link(&link, &base_url),
            daily,
            referrers,
            devices,
            browsers,
            operating_systems,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StoreLinkInput>,
) -> laravel::Result<Redirect> {
    let slug = match input.slug.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        Some(custom) => normalize_custom_slug(custom)?,
        None => generate_unique_slug().await?,
    };

    let expires_at = parse_expires_at(input.expires_at.as_deref())?;
    let password_hash = match input.password {
        Some(pwd) => Some(hash::make(&pwd).await?),
        None => None,
    };

    match create!(Link {
        user: &user,
        slug,
        target_url: input.target_url.trim(),
        title: input.title,
        password_hash,
        expires_at,
    })
    .await
    {
        Ok(_) => {}
        Err(error) if db::is_unique_violation(&error) => {
            invalid!(slug => "Slug ini sudah dipakai tautan lain.");
        }
        Err(error) => return Err(error),
    }

    inertia::flash("toast", "Tautan pendek berhasil dibuat.")?;

    Ok(redirect!(index))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut link: Link,
    Valid(input): Valid<UpdateLinkInput>,
) -> laravel::Result<Redirect> {
    user.authorize(LinkPolicy::update, &link).await?;

    let slug = normalize_custom_slug(&input.slug)?;
    let expires_at = parse_expires_at(input.expires_at.as_deref())?;

    let password_hash: Option<PasswordHash> = if input.remove_password {
        None
    } else if let Some(pwd) = input.password {
        Some(hash::make(&pwd).await?)
    } else {
        link.password_hash.clone()
    };

    match update!(link {
        slug,
        target_url: input.target_url.trim(),
        title: input.title,
        is_active: input.is_active,
        password_hash,
        expires_at,
    })
    .await
    {
        Ok(_) => {}
        Err(error) if db::is_unique_violation(&error) => {
            invalid!(slug => "Slug ini sudah dipakai tautan lain.");
        }
        Err(error) => return Err(error),
    }

    inertia::flash("toast", "Perubahan tautan disimpan.")?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, link: Link) -> laravel::Result<Redirect> {
    user.authorize(LinkPolicy::delete, &link).await?;

    link.delete().await?;
    inertia::flash("toast", "Tautan dihapus.")?;

    Ok(redirect!(index))
}

fn normalize_custom_slug(raw: &str) -> laravel::Result<String> {
    let cleaned = raw.trim().slug();
    if cleaned.is_empty() {
        invalid!(slug => "Slug hanya boleh berisi huruf, angka, dan tanda hubung.");
    }
    if RESERVED_SLUGS.contains(&cleaned.as_str()) {
        invalid!(slug => "Slug ini dipakai sistem, silakan pilih yang lain.");
    }
    Ok(cleaned)
}

async fn generate_unique_slug() -> laravel::Result<String> {
    for _ in 0..8 {
        let candidate = str::random(6).to_lowercase();
        let exists = Link::query().filter(Link::slug.eq(&candidate)).exists().await?;
        if !exists && !RESERVED_SLUGS.contains(&candidate.as_str()) {
            return Ok(candidate);
        }
    }
    Ok(str::random(8).to_lowercase())
}

fn parse_expires_at(raw: Option<&str>) -> laravel::Result<Option<Timestamp>> {
    let Some(text) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };

    match text.parse::<Timestamp>() {
        Ok(ts) => Ok(Some(ts)),
        Err(_) => invalid!(expires_at => "Format tanggal kedaluwarsa tidak valid."),
    }
}

fn aggregate_daily(clicks: &[LinkClick]) -> Vec<DailyPoint> {
    let mut counts: BTreeMap<String, u64> = BTreeMap::new();
    for click in clicks {
        let day = click.clicked_at.to_string();
        let date_only = day.get(..10).unwrap_or(&day).to_owned();
        *counts.entry(date_only).or_insert(0) += 1;
    }

    counts
        .into_iter()
        .map(|(date, clicks)| DailyPoint { date, clicks })
        .collect()
}

fn aggregate_field<F>(clicks: &[LinkClick], extractor: F) -> Vec<BreakdownItem>
where
    F: Fn(&LinkClick) -> &str,
{
    let mut counts: HashMap<String, u64> = HashMap::new();
    for click in clicks {
        *counts.entry(extractor(click).to_owned()).or_insert(0) += 1;
    }

    let mut items: Vec<BreakdownItem> = counts
        .into_iter()
        .map(|(label, count)| BreakdownItem { label, count })
        .collect();
    items.sort_by(|a, b| b.count.cmp(&a.count).then_with(|| a.label.cmp(&b.label)));
    items
}

pub fn validate_safe_target_url(raw: &str, app_url: Option<&str>) -> Result<(), &'static str> {
    let trimmed = raw.trim();
    let host = extract_http_host(trimmed)
        .ok_or("URL tujuan harus berupa alamat http atau https yang valid.")?;

    if is_disallowed_host(&host) {
        return Err("URL tujuan tidak boleh mengarah ke jaringan lokal atau internal.");
    }

    if let Some(app_host) = app_url.and_then(|u| extract_http_host(u.trim()))
        && host == app_host
    {
        return Err("URL tujuan tidak boleh mengarah ke domain Shortlink sendiri.");
    }

    Ok(())
}

fn extract_http_host(url: &str) -> Option<String> {
    let rest = if url.len() >= 8 && url[..8].eq_ignore_ascii_case("https://") {
        &url[8..]
    } else if url.len() >= 7 && url[..7].eq_ignore_ascii_case("http://") {
        &url[7..]
    } else {
        return None;
    };

    let authority_end = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let authority = &rest[..authority_end];
    if authority.is_empty()
        || authority.contains('@')
        || authority.contains('\\')
        || authority.chars().any(char::is_whitespace)
    {
        return None;
    }

    let host = if let Some(after_open) = authority.strip_prefix('[') {
        let close_idx = after_open.find(']')?;
        let ipv6 = &after_open[..close_idx];
        let trailing = &after_open[close_idx + 1..];
        if !trailing.is_empty() {
            let port = trailing.strip_prefix(':')?;
            if port.is_empty() || !port.bytes().all(|b| b.is_ascii_digit()) {
                return None;
            }
        }
        ipv6
    } else if let Some((host_part, port_part)) = authority.split_once(':') {
        if port_part.is_empty() || !port_part.bytes().all(|b| b.is_ascii_digit()) {
            return None;
        }
        host_part
    } else {
        authority
    };

    let normalized = host.trim_end_matches('.').to_ascii_lowercase();
    (!normalized.is_empty()).then_some(normalized)
}

fn is_disallowed_host(host: &str) -> bool {
    if host == "localhost"
        || host.ends_with(".localhost")
        || host.ends_with(".local")
        || host.ends_with(".internal")
        || host.ends_with(".arpa")
        || host == "metadata"
        || host == "metadata.google.internal"
    {
        return true;
    }

    if let Ok(ip) = host.parse::<IpAddr>() {
        return match ip {
            IpAddr::V4(v4) => is_disallowed_ipv4(v4),
            IpAddr::V6(v6) => is_disallowed_ipv6(v6),
        };
    }

    // Reject obfuscated numeric/octal/hex IPv4 hosts (e.g. 2130706433, 0x7f000001, 0177.0.0.1, 127.1).
    is_numeric_ip_notation(host)
}

fn is_disallowed_ipv4(ip: Ipv4Addr) -> bool {
    let octets = ip.octets();
    ip.is_loopback()
        || ip.is_private()
        || ip.is_link_local()
        || ip.is_unspecified()
        || ip.is_broadcast()
        || ip.is_multicast()
        || octets[0] == 0
        || (octets[0] == 100 && (64..=127).contains(&octets[1]))
}

fn is_disallowed_ipv6(ip: Ipv6Addr) -> bool {
    if let Some(mapped) = ip.to_ipv4_mapped().or_else(|| ip.to_ipv4()) {
        return is_disallowed_ipv4(mapped);
    }

    let seg0 = ip.segments()[0];
    ip.is_loopback()
        || ip.is_unspecified()
        || ip.is_multicast()
        || (seg0 & 0xfe00) == 0xfc00
        || (seg0 & 0xffc0) == 0xfe80
}

fn is_numeric_ip_notation(host: &str) -> bool {
    let parts: Vec<&str> = host.split('.').collect();
    if parts.is_empty() || parts.len() > 4 {
        return false;
    }

    parts.iter().all(|part| {
        !part.is_empty()
            && (part.bytes().all(|b| b.is_ascii_digit())
                || part
                    .strip_prefix("0x")
                    .is_some_and(|hex| !hex.is_empty() && hex.bytes().all(|b| b.is_ascii_hexdigit())))
    })
}
