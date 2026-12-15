// Drizzle schema for this space: one row per store scan, holding the full
// report JSON plus the summary fields the history list renders.

import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull(),
  domain: text("domain").notNull(),
  storeName: text("store_name").notNull(),
  // Null for a Not measured scan (homepage couldn't be fetched) — no
  // placeholder score is ever stored as the store's result.
  overall: real("overall"),
  confidence: text("confidence").notNull(),
  nicheLabel: text("niche_label").notNull(),
  reportJson: text("report_json").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
