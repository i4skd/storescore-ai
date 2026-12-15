# StoreScore AI

Paste an e-commerce store URL and get a full audit report: a score out of 10
across 10 categories, strengths, weaknesses, a prioritized action plan, and a
ranking against competitors **in the same niche**.

## Accuracy first

This version was rebuilt and live-tested for honest results:

- **Live scan, not demo data** — the server fetches the real storefront
  (trying www/root and regional storefronts with browser-like headers when a
  store redirects to a thin checkout page or blocks the first request).
- **No invented metrics** — traffic, followers, domain age and desktop/mobile
  speed scores are never fabricated. Speed shows only measured values:
  response time, HTML size, script count. Social shows only found / not found
  with the real profile link.
- **Same-niche competitors** — a fitness store is compared with fitness
  stores, never with itself; competitor scores are labelled benchmark
  estimates.
- **Honest failure** — if a homepage truly can't be fetched, the report says
  "Not measured — couldn't fetch this store" with a retry button. No
  placeholder score is ever shown as a finding.
- **Non-stores are flagged** — sites with no cart/checkout/product signals get
  a clear "doesn't look like an online store" warning instead of a store score.
- **Deterministic scoring** — the same signals always produce the same score;
  strengths, weaknesses and actions come only from checks that actually
  passed or failed.

Live-verified examples (2026-12-15): gymshark.com → 7.8 (High confidence,
fitness competitors), allbirds.com → 7.4 (High, fashion competitors),
example.com → flagged not-a-store, nothing invented.

## Features

- Score /10 with 10 category scores and per-check evidence
- Strengths, weaknesses (by severity) and a prioritized action plan
- Competitor ranking in the same niche
- SEO, speed, trust, tech, social and pricing audits
- History, compare two stores, download the report

## Stack

React + TypeScript client, TypeScript server actions, Drizzle/SQLite storage.
Built by Issam Keddar.
