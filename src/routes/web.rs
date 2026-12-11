use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::{PreventRequestForgery, Throttle};
use laravel::prelude::*;
use laravel::rate_limit::Limit;

use crate::http::handlers::{auth, links, redirects};

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route
            .post("/login", auth::login)
            .middleware(Throttle::per_minute(10).bucket("login"));
        route.get("/register", auth::show_register);
        route
            .post("/register", auth::register)
            .middleware(Throttle::per_minute(5).and(Limit::per_hour(20)).bucket("register"));
    });

    route.middleware(Authenticate).group(|route| {
        route.get("/", links::index);
        route.post("/links", links::store);
        route.get("/links/{link}", links::show);
        route.put("/links/{link}", links::update);
        route.delete("/links/{link}", links::destroy);
        route.post("/logout", auth::logout);
    });

    route
        .get("/{slug}", redirects::show)
        .middleware(Throttle::per_minute(120).bucket("redirect"));
    route
        .post("/{slug}/unlock", redirects::unlock)
        .middleware(Throttle::per_minute(10).bucket("unlock"));

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}
