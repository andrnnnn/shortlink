use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("links", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("slug").length(64).unique();
            table.text("target_url");
            table.string("title").length(160).nullable();
            table.string("password_hash").nullable();
            table.timestamp("expires_at").nullable();
            table.boolean("is_active").default(true);
            table.big_integer("clicks_count").default(0);
            table.timestamp("last_clicked_at").nullable();
            table.timestamps();

            table.index(["user_id", "created_at"]);
        })
        .await
}
