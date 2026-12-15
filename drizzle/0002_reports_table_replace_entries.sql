DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL,
  domain TEXT NOT NULL,
  store_name TEXT NOT NULL,
  overall REAL NOT NULL,
  confidence TEXT NOT NULL,
  niche_label TEXT NOT NULL,
  report_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
