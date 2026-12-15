// Actions for StoreScore AI Live.
//
// The scan runs server-side: `scanStore` fetches the store's homepage
// directly from this server (the original StoreScore scanner logic), parses
// real signals out of the HTML, and scores them with the original analyzer
// engine in ./analyzer. Every finished report is saved to the reports table
// so History survives across visits. The fetch tries the requested
// address, www/root and regional storefronts with browser-like headers;
// when every attempt is blocked, the report is "Not measured" with no
// numeric score instead of a placeholder estimate.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import { buildReport } from "./analyzer/engine";
import { getDemoReport, DEMO_STORES } from "./analyzer/demo";
import { NICHES } from "./analyzer/niches";
import { normalizeUrl, domainOf, parseHtml, rootDomainOf } from "./analyzer/parse";
import type { Niche, Report, Signals } from "./analyzer/types";

const categoryKey = z.enum([
  "speed", "design", "mobile", "product", "pricing",
  "trust", "seo", "checkout", "cx", "social",
]);
const auditStatus = z.enum(["pass", "fail", "warn"]);
const auditItem = z.object({
  label: z.string(),
  status: auditStatus,
  note: z.string().optional(),
});

const reportSchema = z.object({
  id: z.string(),
  url: z.string(),
  domain: z.string(),
  storeName: z.string(),
  favicon: z.string(),
  platform: z.string(),
  language: z.string(),
  currency: z.string(),
  country: z.string(),
  niche: z.enum(["fashion", "beauty", "tech", "home", "fitness", "jewelry", "pets", "food", "general"]),
  nicheLabel: z.string(),
  createdAt: z.string(),
  confidence: z.enum(["High", "Medium", "Estimated", "Not measured"]),
  isDemo: z.boolean(),
  measured: z.boolean(),
  isStore: z.boolean(),
  warnings: z.array(z.string()),
  overall: z.number().nullable(),
  categories: z.array(z.object({
    key: categoryKey,
    label: z.string(),
    score: z.number().nullable(),
    weight: z.number(),
    summary: z.string(),
    evidence: z.array(z.object({ status: auditStatus, text: z.string() })),
  })),
  summary: z.string(),
  strengths: z.array(z.object({ category: categoryKey, title: z.string(), why: z.string() })),
  weaknesses: z.array(z.object({
    category: categoryKey,
    title: z.string(),
    severity: z.enum(["Critical", "Important", "Minor"]),
    cost: z.string(),
  })),
  actions: z.array(z.object({
    category: categoryKey,
    title: z.string(),
    why: z.string(),
    impact: z.enum(["High", "Medium", "Low"]),
    effort: z.enum(["Low", "Medium", "High"]),
    timeframe: z.enum(["Quick Win", "Short-Term", "Long-Term"]),
  })),
  audits: z.object({
    seo: z.array(auditItem),
    speed: z.object({
      responseTime: z.string(),
      htmlSize: z.string(),
      scriptCount: z.string(),
    }),
    trust: z.array(auditItem),
    tech: z.object({
      platform: z.string(),
      payments: z.array(z.string()),
      apps: z.array(z.string()),
      analytics: z.array(z.string()),
    }),
    social: z.array(z.object({
      platform: z.string(),
      found: z.boolean(),
      url: z.string(),
    })),
    pricing: z.object({
      position: z.enum(["Budget", "Average", "Premium", "Not detected"]),
      note: z.string(),
    }),
  }),
  copy: z.array(z.object({ label: z.string(), before: z.string(), after: z.string() })),
  competitors: z.array(z.object({
    name: z.string(),
    url: z.string(),
    nicheFit: z.string(),
    score: z.number(),
    price: z.enum(["Budget", "Average", "Premium"]),
    strength: z.string(),
  })),
});

type ScanOutcome =
  | { ok: true; signals: Signals }
  | { ok: false; reason: "invalid" | "timeout" | "blocked" | "error"; message: string };

/** Full browser-like header sets. Some storefronts (Shopify behind a WAF,
 *  e.g. Gymshark) answer a bare scanner request with HTTP 403 from some
 *  networks while serving the same page to a browser; these profiles look
 *  like ordinary browser navigations, and a blocked attempt is retried with
 *  the next profile before giving up. */
const HEADER_PROFILES: Record<string, string>[] = [
  {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "Accept-Language": "en-US,en;q=0.9",
    "Cache-Control": "max-age=0",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Sec-Fetch-User": "?1",
    "Upgrade-Insecure-Requests": "1",
    "sec-ch-ua": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
  },
  {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "Accept-Language": "en-GB,en;q=0.9",
    Referer: "https://www.google.com/",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "cross-site",
    "Sec-Fetch-User": "?1",
    "Upgrade-Insecure-Requests": "1",
    "sec-ch-ua": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
  },
  {
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-GB,en;q=0.9",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Upgrade-Insecure-Requests": "1",
  },
];

function isPrivateHost(host: string): boolean {
  return (
    host === "localhost" ||
    host.endsWith(".local") ||
    host === "::1" ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  );
}

/** A bot-check interstitial served with HTTP 200 (Cloudflare "Just a
 *  moment...", Akamai "Access Denied", PerimeterX "Pardon Our
 *  Interruption") is a block, not the storefront — treat it like a 403 so
 *  the other candidates/profiles get tried. Real storefronts are excluded
 *  by requiring a challenge title, or challenge wording on a page with
 *  almost no links. */
function isChallengePage(s: Signals): boolean {
  const challengeTitle =
    /just a moment|attention required|access denied|pardon our interruption|are you a human|verify you are human|bot check|security check|checking your browser/i;
  if (challengeTitle.test(s.title)) return true;
  return (
    s.linkCount < 10 &&
    /checking your browser|verify you are (a )?human|press (and|&) hold|complete the captcha|unusual traffic|reference #\d/i.test(
      s.bodyText,
    )
  );
}

/** Fetch one address from the server and parse its signals. */
async function fetchStore(
  url: string,
  profile: Record<string, string>,
  timeoutMs: number,
): Promise<ScanOutcome> {
  const host = new URL(url).hostname;
  if (isPrivateHost(host)) {
    return { ok: false, reason: "invalid", message: "Private addresses can't be analyzed." };
  }
  const started = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: profile,
    });
    const ms = Date.now() - started;
    if (res.status === 401 || res.status === 403 || res.status === 406 || res.status === 429 || res.status === 503) {
      return { ok: false, reason: "blocked", message: `The store blocked our scanner (HTTP ${res.status}).` };
    }
    if (!res.ok) return { ok: false, reason: "error", message: `The site responded with HTTP ${res.status}.` };
    const contentType = res.headers.get("content-type") ?? "";
    if (contentType && !/text\/html|application\/xhtml/i.test(contentType)) {
      return { ok: false, reason: "error", message: "That address didn't return a web page." };
    }
    const html = (await res.text()).slice(0, 2_500_000);
    if (html.length < 300) return { ok: false, reason: "blocked", message: "The page returned almost no content." };
    const signals = parseHtml(res.url || url, html, ms, res.status);
    if (isChallengePage(signals)) {
      return { ok: false, reason: "blocked", message: "The store returned a bot-check page to our scanner." };
    }
    return { ok: true, signals };
  } catch (e) {
    const name = (e as Error)?.name;
    if (name === "TimeoutError" || name === "AbortError") {
      return { ok: false, reason: "timeout", message: "The store took too long to respond." };
    }
    return { ok: false, reason: "error", message: "We couldn't reach this website." };
  }
}

const LIMITED_PAGE_WARNING =
  "The store returned a limited page to our scanner, so some checks may be false negatives";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function isCheckoutHost(url: string): boolean {
  return hostOf(url).includes("checkout");
}

/** A fetched page that doesn't represent the storefront: it landed on a
 *  checkout subdomain (e.g. gymshark.com → us.checkout.gymshark.com, a
 *  "Redirecting..." shell with no title or social links), is password
 *  protected, has no title, or carries very little body text / very few
 *  links. Scoring such a page produces false negatives, so the other
 *  storefront addresses are tried. */
function isThinPage(s: Signals): boolean {
  return (
    isCheckoutHost(s.url) ||
    s.passwordProtected ||
    !s.title.trim() ||
    s.bodyText.trim().length < 300 ||
    s.linkCount < 10
  );
}

/** How much real page content a response carries: body text (capped where
 *  parseHtml caps it) plus link count. The richest response wins. */
function richness(s: Signals): number {
  return Math.min(s.bodyText.trim().length, 4000) + s.linkCount * 10;
}

type FetchOutcome =
  | { ok: true; signals: Signals; limited: boolean }
  | { ok: false; reason: "invalid" | "timeout" | "blocked" | "error"; message: string };

/** Fetch the storefront, trying several addresses before giving up.
 *
 *  A single address can fail while the store itself is fine: the apex
 *  domain may answer 403 to this server's network, redirect to a checkout
 *  shell, or serve a bot-check page, while www.<root> (or a regional
 *  storefront like uk.<root>) serves the real homepage. So: try the
 *  requested address, www.<root> and https://<root>; retry any blocked
 *  address with a different browser header profile; then try regional
 *  variants. The first full (non-thin) response wins; if every success is
 *  thin, the richest one is scored with a limited-page warning. A
 *  candidate that redirects to a different registrable domain is never
 *  accepted, so an unrelated site can't replace the store asked for.
 *  Only when no candidate returns a page at all is the scan not measured. */
async function fetchStoreWithCandidates(url: string): Promise<FetchOutcome> {
  const root = rootDomainOf(domainOf(url));
  const deadline = Date.now() + 45_000;
  const attempted = new Set<string>();
  const failures: { reason: "timeout" | "blocked" | "error"; message: string }[] = [];
  let bestThin: Signals | null = null;
  let sawBlocked = false;

  async function attempt(
    candidate: string,
    profileIndex: number,
    isRequested: boolean,
  ): Promise<Signals | null> {
    const key = `${candidate.replace(/\/+$/, "").toLowerCase()}#${profileIndex}`;
    if (attempted.has(key)) return null;
    attempted.add(key);
    const remaining = deadline - Date.now();
    if (remaining < 2_000) return null;
    const profile = HEADER_PROFILES[profileIndex] ?? HEADER_PROFILES[0]!;
    const res = await fetchStore(candidate, profile, Math.min(9_000, remaining));
    if (!res.ok) {
      if (res.reason === "invalid") throw new Error(res.message);
      if (res.reason === "blocked") sawBlocked = true;
      failures.push({ reason: res.reason, message: res.message });
      return null;
    }
    // The requested address may legitimately redirect to a new domain
    // (brand moved); generated candidates must stay on the same store.
    if (!isRequested && rootDomainOf(hostOf(res.signals.url)) !== root) return null;
    if (!isThinPage(res.signals)) return res.signals;
    if (!bestThin || richness(res.signals) > richness(bestThin)) bestThin = res.signals;
    return null;
  }

  const primary = [url, `https://www.${root}`, `https://${root}`];
  const blockedPrimary: string[] = [];
  for (const [i, candidate] of primary.entries()) {
    const before = failures.length;
    const hit = await attempt(candidate, 0, i === 0);
    if (hit) return { ok: true, signals: hit, limited: false };
    if (failures.slice(before).some((f) => f.reason === "blocked")) blockedPrimary.push(candidate);
    // A plain non-store page (e.g. example.com) that loaded fine needs no
    // regional variants — only keep hunting when something was blocked or
    // the thin page we got looks like a store/checkout shell.
    if (i === primary.length - 1) break;
  }

  // Blocked addresses get another chance with different browser headers,
  // www first (the canonical storefront), then the requested address.
  const retryOrder = [...blockedPrimary].sort(
    (a, b) => Number(b.includes("://www.")) - Number(a.includes("://www.")),
  );
  for (const candidate of retryOrder) {
    for (const profileIndex of [1, 2]) {
      const before = failures.length;
      const hit = await attempt(candidate, profileIndex, candidate === url);
      if (hit) return { ok: true, signals: hit, limited: false };
      // Stop cycling profiles for this address once it stops blocking
      // (e.g. it now loads but thin) — other candidates matter more.
      const last = failures[failures.length - 1];
      if (failures.length === before || !last || last.reason !== "blocked") break;
    }
  }

  // bestThin is assigned inside the attempt closure, which TS narrowing
  // doesn't track — read it through an explicitly typed alias.
  const thinSoFar = bestThin as Signals | null;
  const thinLooksLikeStore =
    thinSoFar !== null && (thinSoFar.isStore || isCheckoutHost(thinSoFar.url));
  if (sawBlocked || thinLooksLikeStore) {
    for (const sub of ["uk", "us", "eu", "ca", "au"]) {
      const hit = await attempt(`https://${sub}.${root}`, 0, false);
      if (hit) return { ok: true, signals: hit, limited: false };
    }
    // One last try on the UK storefront with the alternate headers.
    const hit = await attempt(`https://uk.${root}`, 1, false);
    if (hit) return { ok: true, signals: hit, limited: false };
  }

  const best = bestThin as Signals | null;
  if (best) return { ok: true, signals: best, limited: true };
  const failure =
    failures.find((f) => f.reason === "blocked") ??
    failures.find((f) => f.reason === "timeout") ??
    failures[failures.length - 1] ??
    ({ reason: "error", message: "We couldn't reach this website." } as const);
  return { ok: false, reason: failure.reason, message: failure.message };
}

/** Domain and store name come from the storefront, never from a checkout
 *  subdomain: a still-thin checkout page reports as the root domain with the
 *  brand label taken from it, not "us.checkout.…". */
function storefrontSignals(s: Signals): Signals {
  if (!isCheckoutHost(s.url)) return s;
  const root = rootDomainOf(hostOf(s.url));
  const label = root.split(".")[0] ?? root;
  return { ...s, domain: root, siteName: label.replace(/^\w/, (c) => c.toUpperCase()) };
}

/** Scan a store live. If no storefront address can be fetched at all, the
 *  report is honestly "Not measured" with no numeric score — never a
 *  placeholder estimate presented as the store's result. */
async function analyzeStore(
  raw: string,
  choice: { country?: string | undefined; niche?: Niche | undefined },
): Promise<Report> {
  const url = normalizeUrl(raw);
  if (!url) throw new Error("That doesn't look like a valid web address.");
  const domain = domainOf(url);
  const demo = getDemoReport(domain.replace(/[^a-z0-9]+/gi, "-"), choice);
  let report: Report;
  if (demo) report = demo;
  else {
    const res = await fetchStoreWithCandidates(url);
    if (!res.ok && res.reason === "invalid") throw new Error(res.message);
    if (res.ok) {
      // Every attempt was still thin: say so and drop confidence to
      // Estimated. A thin non-store page keeps its own not-a-store warning
      // (and Estimated confidence) instead of being called a limited store.
      const limitedStore = res.limited && (res.signals.isStore || isCheckoutHost(res.signals.url));
      report = buildReport(storefrontSignals(res.signals), {
        ...choice,
        ...(limitedStore
          ? { confidence: "Estimated" as const, warnings: [LIMITED_PAGE_WARNING] }
          : {}),
      });
    } else {
      report = buildReport(
        { url, domain },
        { ...choice, warnings: [res.message] },
      );
    }
  }
  return report;
}


/** Reports saved before the accuracy fix carry invented fields (traffic,
 *  followers, desktop/mobile speed scores, competitor traffic). Strip them
 *  on read so reopening an old report never shows invented numbers.
 *  Reports saved before the not-measured fix also carry a placeholder
 *  numeric score (e.g. 4.1) for stores whose homepage was never fetched;
 *  those read back as Not measured with no score at all. */
function normalizeStoredReport(raw: unknown): Report {
  const r = raw as Report & {
    audits: Report["audits"] & Record<string, unknown>;
    competitors: (Report["competitors"][number] & Record<string, unknown>)[];
  };
  const audits = r.audits as unknown as Record<string, unknown>;
  const speed = audits.speed as Record<string, unknown> | undefined;
  const social = (audits.social as Record<string, unknown>[] | undefined) ?? [];
  const pricing = audits.pricing as Record<string, unknown> | undefined;
  const storedMeasured = (r as { measured?: unknown }).measured;
  const warningText = (r.warnings ?? []).join(" ");
  const legacyUnfetched =
    typeof storedMeasured !== "boolean" &&
    (/blocked our scanner|bot-check|scores below are estimates|couldn't be fetched|took too long to respond|couldn't reach this website|almost no content/i.test(
      warningText,
    ) ||
      /couldn't be fetched|scores below are placeholders/i.test(r.summary ?? "") ||
      (r.confidence === "Estimated" &&
        r.nicheLabel === "Not detected" &&
        speed?.responseTime === "Not measured"));
  const measured = typeof storedMeasured === "boolean" ? storedMeasured : !legacyUnfetched;
  const warnings = (r.warnings ?? []).map((w) =>
    w.replace(/\s*Scores below are estimates\.?/i, "").trim(),
  );
  return {
    ...r,
    measured,
    isStore: measured && (typeof r.isStore === "boolean" ? r.isStore : true),
    confidence: measured ? r.confidence : "Not measured",
    nicheLabel: measured ? r.nicheLabel : "Not detected",
    warnings,
    overall: measured ? r.overall : null,
    categories: (r.categories ?? []).map((c) =>
      measured
        ? c
        : {
            ...c,
            score: null,
            summary:
              "Not measured — the homepage couldn't be fetched, so this category wasn't checked.",
          },
    ),
    summary: measured
      ? r.summary
      : `Not measured — couldn't fetch this store. ${r.storeName}'s homepage couldn't be fetched, so no score was calculated and nothing here is a finding about this site. Press Re-analyze to try the live fetch again.`,
    strengths: measured ? r.strengths : [],
    weaknesses: measured ? r.weaknesses : [],
    actions: measured ? r.actions : [],
    copy: measured ? r.copy : [],
    competitors: !measured
      ? []
      : (r.competitors ?? [])
      .filter((c) => {
        const name = String(c.name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
        const parts = String(r.domain ?? "").replace(/^www\./, "").split(".").filter(Boolean);
        const root = (parts[parts.length - 2] ?? parts[0] ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
        return name !== root;
      })
      .map((c) => ({
        name: c.name,
        url: c.url,
        nicheFit: c.nicheFit,
        score: c.score,
        price: c.price,
        strength: c.strength,
      })),
    audits: {
      seo: r.audits.seo,
      speed:
        speed && typeof speed.responseTime === "string"
          ? (speed as unknown as Report["audits"]["speed"])
          : { responseTime: "Not measured", htmlSize: "Not measured", scriptCount: "Not measured" },
      trust: r.audits.trust,
      tech: r.audits.tech,
      social: social.map((s) => ({
        platform: String(s.platform ?? ""),
        found: !!s.found,
        url: typeof s.url === "string" && /^https?:\/\//i.test(s.url) ? s.url : "",
      })),
      pricing: {
        position: (pricing?.position as Report["audits"]["pricing"]["position"]) ?? "Not detected",
        note: typeof pricing?.note === "string" ? pricing.note : "Pricing position was not measured.",
      },
    },
  };
}

async function saveReport(ctx: Ctx, report: Report): Promise<number> {
  const db = ctx.db<typeof schema>();
  const result = await db
    .insert(schema.reports)
    .values({
      slug: report.id,
      domain: report.domain,
      storeName: report.storeName,
      overall: report.overall,
      confidence: report.confidence,
      nicheLabel: report.nicheLabel,
      reportJson: JSON.stringify(report),
    })
    .returning({ id: schema.reports.id });
  const inserted = result[0];
  if (!inserted) throw new Error("Could not save the report.");
  return inserted.id;
}

const COUNTRIES = [
  "Algeria", "Morocco", "Tunisia", "Egypt", "Saudi Arabia", "UAE", "France",
  "United Kingdom", "Germany", "Spain", "Italy", "Netherlands",
  "United States", "Canada", "Australia", "India", "Turkey", "International",
];

const okResponse = z.object({ ok: z.literal(true) });

export const Actions = {
  getScanOptions: defineAction({
    description: "Returns the country list, niche list, and sample stores for the scan form.",
    request: z.object({}),
    response: z.object({
      countries: z.array(z.string()),
      niches: z.array(z.object({ key: z.string(), label: z.string() })),
      demoStores: z.array(z.object({ domain: z.string(), name: z.string(), niche: z.string() })),
    }),
    async handler() {
      return {
        countries: COUNTRIES,
        niches: (Object.keys(NICHES) as Niche[]).map((key) => ({ key, label: NICHES[key].label })),
        demoStores: DEMO_STORES,
      };
    },
  }),

  scanStore: defineAction({
    description:
      "Scans a store live from the server (real fetch of its homepage, trying www/root/regional storefront addresses), scores it out of 10 across 10 categories, saves the report to history, and returns it. If the homepage cannot be fetched at all, returns a Not measured report with no numeric score.",
    request: z.object({
      url: z.string().min(1).max(500),
      country: z.string().max(60).optional(),
      niche: z
        .enum(["fashion", "beauty", "tech", "home", "fitness", "jewelry", "pets", "food", "general"])
        .optional(),
    }),
    response: z.object({ historyId: z.number(), report: reportSchema }),
    async handler(ctx, args) {
      const report = await analyzeStore(args.url, {
        country: args.country,
        niche: args.niche,
      });
      const historyId = await saveReport(ctx, report);
      ctx.invalidateQueries();
      return { historyId, report };
    },
  }),

  listHistory: defineAction({
    description: "Lists saved scan reports, newest first, with score and confidence for each.",
    request: z.object({
      limit: z.number().int().positive().max(100).default(50),
    }),
    response: z.object({
      entries: z.array(
        z.object({
          historyId: z.number(),
          slug: z.string(),
          domain: z.string(),
          storeName: z.string(),
          overall: z.number().nullable(),
          confidence: z.string(),
          nicheLabel: z.string(),
          createdAt: z.string(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.reports)
        .orderBy(desc(schema.reports.id))
        .limit(args.limit);
      return {
        entries: rows.map((row) => {
          // Derive score/confidence from the normalized report so legacy
          // placeholder scores (saved before the not-measured fix) never
          // show in History; fall back to the summary columns if the
          // stored JSON can't be read.
          let overall: number | null = row.overall;
          let confidence = row.confidence;
          let nicheLabel = row.nicheLabel;
          try {
            const report = normalizeStoredReport(JSON.parse(row.reportJson));
            overall = report.overall;
            confidence = report.confidence;
            nicheLabel = report.nicheLabel;
          } catch {
            // keep column values
          }
          return {
            historyId: row.id,
            slug: row.slug,
            domain: row.domain,
            storeName: row.storeName,
            overall,
            confidence,
            nicheLabel,
            createdAt: row.createdAt.toISOString(),
          };
        }),
      };
    },
  }),

  getReport: defineAction({
    description: "Returns one saved report in full, by its history entry id.",
    request: z.object({ historyId: z.number().int().positive() }),
    response: z.object({ report: reportSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.reports)
        .where(eq(schema.reports.id, args.historyId))
        .limit(1);
      const row = rows[0];
      if (!row) throw new Error("That report is no longer in your history.");
      return { report: normalizeStoredReport(JSON.parse(row.reportJson)) };
    },
  }),

  clearHistory: defineAction({
    description: "Deletes every saved scan report from history.",
    request: z.object({}),
    response: okResponse,
    async handler(ctx): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.reports);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
