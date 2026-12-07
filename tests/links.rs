use app::jobs::RecordLinkClick;
use app::models::{Link, User};
use laravel::model::create;
use laravel::prelude::*;
use laravel::queue;
use laravel::testing::prelude::*;

#[laravel::test]
async fn users_can_create_update_and_delete_links(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/links")
        .acting_as(&user)
        .json(json!({
            "target_url": "https://laravel.com/rust",
            "slug": "laravel-rust",
            "title": "Laravel for Rust",
        }))
        .await
        .assert_redirect();

    let link = Link::query()
        .filter(Link::slug.eq("laravel-rust"))
        .first()
        .await?
        .expect("created link");

    assert_eq!(link.user_id, user.id);
    assert_eq!(link.target_url, "https://laravel.com/rust");

    app.put(&format!("/links/{}", link.id))
        .acting_as(&user)
        .json(json!({
            "target_url": "https://rust-lang.org",
            "slug": "rust-home",
            "title": "Rust",
            "is_active": true,
        }))
        .await
        .assert_redirect();

    app.assert_database_has(
        "links",
        json!({ "id": link.id, "slug": "rust-home", "target_url": "https://rust-lang.org" }),
    )
    .await;

    app.delete(&format!("/links/{}", link.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    app.assert_database_missing("links", json!({ "id": link.id }))
        .await;

    Ok(())
}

#[laravel::test]
async fn visiting_a_shortlink_redirects_and_queues_analytics_job(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let queue = queue::fake();

    let link = create!(Link {
        user: &user,
        slug: "promo",
        target_url: "https://example.com/offer",
    })
    .await?;

    app.get("/promo")
        .header("referer", "https://github.com/laravel")
        .header(
            "user-agent",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0",
        )
        .await
        .assert_redirect_to("https://example.com/offer");

    queue.assert_pushed_where::<RecordLinkClick>(|job| {
        job.link_id == link.id && job.referrer.as_deref() == Some("https://github.com/laravel")
    });

    Ok(())
}

#[laravel::test]
async fn record_link_click_job_logs_click_and_increments_counter(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let link = create!(Link {
        user: &user,
        slug: "docs",
        target_url: "https://laravel.com/docs",
    })
    .await?;

    app.job(RecordLinkClick {
        link_id: link.id,
        referrer: Some("https://www.google.com/search?q=rust".into()),
        user_agent: Some("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1".into()),
        clicked_at: laravel::now().timestamp(),
    })
    .await
    .assert_succeeded();

    let refreshed = Link::find_or_fail(link.id).await?;
    assert_eq!(refreshed.clicks_count, 1);
    assert!(refreshed.last_clicked_at.is_some());

    app.assert_database_has(
        "link_clicks",
        json!({
            "link_id": link.id,
            "referrer": "google.com",
            "device_type": "mobile",
            "browser": "Safari",
            "os": "iOS",
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn users_cannot_access_another_users_link(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let stranger = User::factory().create().await?;

    let link = create!(Link {
        user: &owner,
        slug: "private-doc",
        target_url: "https://example.com/secret",
    })
    .await?;

    app.get(&format!("/links/{}", link.id))
        .acting_as(&stranger)
        .await
        .assert_not_found();

    app.delete(&format!("/links/{}", link.id))
        .acting_as(&stranger)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn expired_links_render_unavailable_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let expires_at = laravel::now() + 1.hours();

    create!(Link {
        user: &user,
        slug: "flash-sale",
        target_url: "https://example.com/sale",
        expires_at: expires_at.timestamp(),
    })
    .await?;

    app.travel(2.hours());

    app.get("/flash-sale").await.assert_ok();

    Ok(())
}
