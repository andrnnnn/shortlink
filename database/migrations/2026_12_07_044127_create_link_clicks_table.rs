use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("link_clicks", |table| {
            table.id();
            table.foreign_id("link_id").constrained().cascade_on_delete();
            table.string("referrer").length(255).nullable();
            table.string("device_type").length(32).default("desktop");
            table.string("browser").length(64).nullable();
            table.string("os").length(64).nullable();
            table.timestamp("clicked_at");

            table.index(["link_id", "clicked_at"]);
        })
        .await
}
