CREATE TABLE reports_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL,
  domain TEXT NOT NULL,
  store_name TEXT NOT NULL,
  overall REAL,
  confidence TEXT NOT NULL,
  niche_label TEXT NOT NULL,
  report_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO reports_new (id, slug, domain, store_name, overall, confidence, niche_label, report_json, created_at)
SELECT id, slug, domain, store_name, overall, confidence, niche_label, report_json, created_at FROM reports;
--> statement-breakpoint
DROP TABLE reports;
--> statement-breakpoint
ALTER TABLE reports_new RENAME TO reports;
