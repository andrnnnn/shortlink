use laravel::model::{create, update};
use laravel::queue::{Queueable, job};
use laravel::time::Timestamp;

use crate::models::{Link, LinkClick};

#[derive(Queueable)]
pub struct RecordLinkClick {
    pub link_id: u64,
    pub referrer: Option<String>,
    pub user_agent: Option<String>,
    pub clicked_at: Timestamp,
}

#[job]
impl RecordLinkClick {
    pub async fn handle(self) -> laravel::Result<()> {
        let referrer = self.referrer.as_deref().and_then(extract_host);
        let ua = self.user_agent.as_deref().unwrap_or("");
        let device_type = detect_device(ua);
        let browser = detect_browser(ua);
        let os = detect_os(ua);

        create!(LinkClick {
            link_id: self.link_id,
            referrer,
            device_type,
            browser,
            os,
            clicked_at: self.clicked_at,
        })
        .await?;

        update!(Link::query().filter(Link::id.eq(self.link_id)) {
            clicks_count += 1,
            last_clicked_at: self.clicked_at,
        })
        .await?;

        Ok(())
    }
}

fn extract_host(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    let without_scheme = trimmed
        .strip_prefix("https://")
        .or_else(|| trimmed.strip_prefix("http://"))?;
    let host = without_scheme.split('/').next()?.split(':').next()?;
    let host = host.strip_prefix("www.").unwrap_or(host);

    (!host.is_empty()).then(|| host.to_lowercase())
}

fn detect_device(ua: &str) -> &'static str {
    let lower = ua.to_lowercase();
    if lower.contains("bot") || lower.contains("crawler") || lower.contains("spider") {
        "bot"
    } else if lower.contains("ipad") || lower.contains("tablet") {
        "tablet"
    } else if lower.contains("mobile") || lower.contains("iphone") || lower.contains("android") {
        "mobile"
    } else {
        "desktop"
    }
}

fn detect_browser(ua: &str) -> Option<&'static str> {
    if ua.contains("Edg/") {
        Some("Edge")
    } else if ua.contains("OPR/") || ua.contains("Opera") {
        Some("Opera")
    } else if ua.contains("Chrome/") {
        Some("Chrome")
    } else if ua.contains("Firefox/") {
        Some("Firefox")
    } else if ua.contains("Safari/") {
        Some("Safari")
    } else {
        None
    }
}

fn detect_os(ua: &str) -> Option<&'static str> {
    if ua.contains("Windows") {
        Some("Windows")
    } else if ua.contains("Android") {
        Some("Android")
    } else if ua.contains("iPhone") || ua.contains("iPad") {
        Some("iOS")
    } else if ua.contains("Mac OS X") {
        Some("macOS")
    } else if ua.contains("Linux") {
        Some("Linux")
    } else {
        None
    }
}
