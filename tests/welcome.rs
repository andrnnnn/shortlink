use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_redirected_to_login(app: Application) {
    app.get("/").await.assert_redirect_to("/login");
    app.get("/login").await.assert_ok();
    app.get("/register").await.assert_ok();
}
