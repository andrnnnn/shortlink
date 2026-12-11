use laravel::rate_limit::TooManyAttempts;
use laravel::testing::prelude::*;

#[laravel::test]
async fn register_is_rate_limited(app: Application) {
    for i in 0..5 {
        app.post("/register")
            .json(json!({
                "name": "Test User",
                "email": format!("user{i}@example.com"),
                "password": "StrongPassword123!",
                "password_confirmation": "StrongPassword123!",
            }))
            .await
            .assert_redirect();
    }

    app.post("/register")
        .json(json!({
            "name": "Test User",
            "email": "blocked@example.com",
            "password": "StrongPassword123!",
            "password_confirmation": "StrongPassword123!",
        }))
        .await
        .assert_status(429)
        .assert_header("x-ratelimit-remaining", "0")
        .assert_error::<TooManyAttempts>();
}
