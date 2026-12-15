import type { Niche } from "./types";
import type {
Action,
CategoryKey,
CategoryScore,
Competitor,
Confidence,
Evidence,
Report,
Signals,
Strength,
Weakness,
} from "./types";
import { NICHES, detectNiche } from "./niches";
import { localCompetitors } from "./local";
import { slugOf } from "./parse";

export const CATEGORY_META: Record<CategoryKey, { label: string; short: string; weight: number }> = {
  speed: { label: "Website Speed & Performance", short: "Speed", weight: 1.1 },
  design: { label: "Design, Branding & Visual Appeal", short: "Design", weight: 1 },
  mobile: { label: "Mobile Experience & Responsiveness", short: "Mobile", weight: 1.1 },
  product: { label: "Product Presentation", short: "Product", weight: 1.1 },
  pricing: { label: "Pricing, Value & Offers", short: "Pricing", weight: 0.8 },
  trust: { label: "Trust & Social Proof", short: "Trust", weight: 1.2 },
  seo: { label: "SEO & Discoverability", short: "SEO", weight: 1 },
  checkout: { label: "Checkout, Payments & Shipping", short: "Checkout", weight: 1.1 },
  cx: { label: "Customer Experience & Support", short: "Support", weight: 0.8 },
  social: { label: "Social Media & Marketing", short: "Social", weight: 0.8 },
};
export const CATEGORY_KEYS = Object.keys(CATEGORY_META) as CategoryKey[];

export function scoreLabel(s: number): "Excellent" | "Good" | "Needs Work" | "Poor" {
  if (s >= 8.5) return "Excellent";
  if (s >= 7) return "Good";
  if (s >= 5) return "Needs Work";
  return "Poor";
}

export function weightedOverall(cats: { key: CategoryKey; score: number }[]) {
  let sum = 0;
  let w = 0;
  for (const c of cats) {
    sum += c.score * CATEGORY_META[c.key].weight;
    w += CATEGORY_META[c.key].weight;
  }
  return Math.round((sum / w) * 10) / 10;
}

const clamp = (n: number) => Math.round(Math.max(1, Math.min(9.8, n)) * 10) / 10;

interface Check {
  cat: CategoryKey;
  test: (s: Signals) => boolean;
  pass: string;
  fail: string;
  pts: number;
  strength?: [string, string];
  weakness?: [string, Weakness["severity"], string];
  action?: [string, string, Action["impact"], Action["effort"], Action["timeframe"]];
}

const CHECKS: Check[] = [
  // speed
  { cat: "speed", test: (s) => s.responseMs < 900, pass: "Server responded quickly", fail: "Slow server response time", pts: 2,
    strength: ["Fast first response", "Pages start loading in under a second, which keeps impatient mobile shoppers from bouncing."],
    weakness: ["Slow server response", "Critical", "Every extra second of load time can cut conversions by ~7% and raises bounce rate."],
    action: ["Enable a CDN and full-page caching", "Cuts time-to-first-byte so shoppers see products sooner.", "High", "Medium", "Short-Term"] },
  { cat: "speed", test: (s) => s.htmlKb < 450, pass: "Lightweight homepage HTML", fail: "Heavy homepage markup", pts: 1.5,
    weakness: ["Bloated homepage", "Important", "Heavy pages load slowly on 4G, losing mobile shoppers before they see a product."],
    action: ["Remove unused apps and inline scripts", "Each abandoned app often leaves code that slows every page.", "High", "Low", "Quick Win"] },
  { cat: "speed", test: (s) => s.scriptCount < 45, pass: "Reasonable number of scripts", fail: "Too many third-party scripts", pts: 1.2,
    action: ["Audit and defer third-party scripts", "Fewer blocking scripts means faster interaction on phones.", "Medium", "Medium", "Short-Term"] },
  // design
  { cat: "design", test: (s) => !!s.favicon && s.hasOgTags, pass: "Branded favicon and social previews", fail: "Missing social share previews", pts: 1.5,
    strength: ["Consistent brand presentation", "Branded icons and share previews make the store look established wherever it's shared."],
    action: ["Add Open Graph images for key pages", "Links shared on WhatsApp, Instagram and Facebook will show a branded preview.", "Medium", "Low", "Quick Win"] },
  { cat: "design", test: (s) => s.imgCount >= 12, pass: "Visually rich homepage", fail: "Few visuals on the homepage", pts: 1.5,
    strength: ["Visually rich homepage", "Plenty of imagery helps shoppers picture the products and stay longer."],
    weakness: ["Text-heavy homepage", "Minor", "Shoppers scan visually; fewer images means less emotional pull to browse."] },
  { cat: "design", test: (s) => s.h1.length >= 1, pass: "Clear main headline", fail: "No clear headline on homepage", pts: 1,
    weakness: ["No clear value proposition headline", "Important", "Visitors can't tell in 5 seconds why to buy here, so many leave."],
    action: ["Write a benefit-driven homepage headline", "A clear promise above the fold lifts click-through to collections.", "High", "Low", "Quick Win"] },
  // mobile
  { cat: "mobile", test: (s) => s.hasViewport, pass: "Mobile viewport configured", fail: "No mobile viewport tag", pts: 3,
    strength: ["Mobile-ready layout", "Over 70% of e-commerce traffic is mobile, and this store adapts to small screens."],
    weakness: ["Not optimized for phones", "Critical", "Most shoppers are on mobile; a broken layout loses the majority of visitors."],
    action: ["Make the theme fully responsive", "Mobile is where most of the traffic and sales happen.", "High", "High", "Short-Term"] },
  { cat: "mobile", test: (s) => s.payments.some((p) => /Apple|Google|Shop Pay/.test(p)), pass: "Express mobile wallets available", fail: "No one-tap mobile wallets detected", pts: 1.5,
    strength: ["One-tap mobile payments", "Apple Pay / Shop Pay let phone shoppers check out in seconds without typing card details."],
    weakness: ["No express mobile checkout", "Important", "Typing card details on a phone is the #1 cause of mobile cart abandonment."],
    action: ["Enable Apple Pay, Google Pay and Shop Pay", "Express wallets can lift mobile conversion 10–20%.", "High", "Low", "Quick Win"] },
  // product
  { cat: "product", test: (s) => s.productSchema, pass: "Product structured data present", fail: "No product structured data", pts: 2,
    action: ["Add Product schema with price and reviews", "Unlocks star ratings and prices in Google results.", "Medium", "Low", "Quick Win"] },
  { cat: "product", test: (s) => s.reviewApps.length > 0, pass: "Product reviews app installed", fail: "No product reviews detected", pts: 2.5,
    strength: ["Customer reviews on products", "Reviews are the most-read content on a product page and directly lift conversion."],
    weakness: ["No visible product reviews", "Critical", "Pages without reviews convert up to 3x worse; shoppers don't trust unproven products."],
    action: ["Install a photo reviews app and send post-purchase review emails", "Social proof on product pages is the biggest single conversion lever.", "High", "Low", "Quick Win"] },
  { cat: "product", test: (s) => s.imgCount >= 20, pass: "Generous product imagery", fail: "Limited product imagery", pts: 1,
    action: ["Shoot lifestyle + detail photos for top 10 products", "Shoppers can't touch products, so photos must answer every question.", "Medium", "Medium", "Short-Term"] },
  // pricing
  { cat: "pricing", test: (s) => s.freeShipping, pass: "Free shipping messaging", fail: "No free shipping offer communicated", pts: 2,
    strength: ["Free shipping offer", "Unexpected shipping costs are the #1 reason for cart abandonment — this removes it."],
    weakness: ["Shipping costs unclear", "Important", "Hidden or surprise shipping fees cause abandoned carts at the last step."],
    action: ["Add a free-shipping threshold bar", "Raises average order value while reducing checkout surprises.", "High", "Low", "Quick Win"] },
  { cat: "pricing", test: (s) => s.discounts, pass: "Active offers or sale messaging", fail: "No offers or bundles visible", pts: 1.5,
    strength: ["Active promotions", "Visible offers give fence-sitters a reason to buy today."],
    action: ["Create bundles and a first-order offer", "Bundles raise order value; welcome offers convert first-time visitors.", "Medium", "Low", "Short-Term"] },
  // trust
  { cat: "trust", test: (s) => s.https, pass: "SSL secured (HTTPS)", fail: "Site not secured with HTTPS", pts: 1.5,
    strength: ["Secure HTTPS connection", "The padlock reassures shoppers their payment details are safe."],
    weakness: ["No HTTPS security", "Critical", "Browsers flag the site as 'Not secure', which stops most buyers instantly."] },
  { cat: "trust", test: (s) => s.links.returns, pass: "Returns / refund policy linked", fail: "No returns policy found", pts: 1.5,
    strength: ["Clear returns policy", "Easy-to-find returns info lowers the risk of buying for first-time customers."],
    weakness: ["Returns policy hard to find", "Important", "Shoppers who can't find returns info assume the worst and leave."],
    action: ["Link returns policy in header, footer and product pages", "Reducing perceived risk directly increases first purchases.", "High", "Low", "Quick Win"] },
  { cat: "trust", test: (s) => s.guarantee, pass: "Guarantee or warranty promoted", fail: "No guarantee or warranty promoted", pts: 1,
    weakness: ["No money-back guarantee", "Minor", "Without a guarantee, new visitors carry all the risk of trying the brand."],
    action: ["Promote a 30-day money-back guarantee", "Risk reversal is one of the fastest trust builders.", "Medium", "Low", "Quick Win"] },
  { cat: "trust", test: (s) => s.links.privacy && s.links.terms, pass: "Privacy & terms pages present", fail: "Legal pages incomplete", pts: 1,
    action: ["Publish privacy policy and terms of service", "Required by payment providers and expected by careful buyers.", "Medium", "Low", "Quick Win"] },
  { cat: "trust", test: (s) => s.links.about, pass: "About / brand story page", fail: "No brand story page", pts: 0.8,
    strength: ["Brand story page", "Shoppers buy from people — a founder story makes a small brand feel real."],
    action: ["Write an 'Our Story' page with founder photo", "Humanizes the brand and supports premium pricing.", "Medium", "Low", "Short-Term"] },
  // seo
  { cat: "seo", test: (s) => s.title.length >= 25 && s.title.length <= 65, pass: "Well-sized page title", fail: "Page title too short or too long", pts: 1.5,
    weakness: ["Weak homepage title tag", "Important", "Google shows a truncated or vague title, lowering clicks from search."],
    action: ["Rewrite title tag with niche keyword + brand", "Better titles raise search click-through rate.", "Medium", "Low", "Quick Win"] },
  { cat: "seo", test: (s) => s.description.length >= 70 && s.description.length <= 170, pass: "Meta description optimized", fail: "Meta description missing or poor", pts: 1.5,
    weakness: ["Missing meta description", "Minor", "Google writes its own snippet, often pulling irrelevant text."],
    action: ["Write a 150-character meta description", "A persuasive snippet earns more clicks from Google.", "Medium", "Low", "Quick Win"] },
  { cat: "seo", test: (s) => s.structuredData, pass: "Structured data (JSON-LD) found", fail: "No structured data", pts: 1.2,
    strength: ["Search-friendly structured data", "Rich results (stars, prices) make listings stand out in Google."] },
  { cat: "seo", test: (s) => s.imgCount === 0 || s.imgNoAlt / Math.max(1, s.imgCount) < 0.2, pass: "Images have alt text", fail: "Many images missing alt text", pts: 1,
    weakness: ["Images missing alt text", "Minor", "Lost Google Image traffic and poorer accessibility for screen readers."],
    action: ["Add descriptive alt text to product images", "Wins Google Images traffic and improves accessibility.", "Low", "Low", "Short-Term"] },
  { cat: "seo", test: (s) => s.hasCanonical, pass: "Canonical tags set", fail: "No canonical tag", pts: 0.8 },
  // checkout
  { cat: "checkout", test: (s) => s.payments.length >= 3, pass: "Multiple payment methods", fail: "Few payment options detected", pts: 2,
    strength: ["Wide choice of payment methods", "Letting shoppers pay their preferred way removes a common checkout blocker."],
    weakness: ["Limited payment options", "Important", "Shoppers who don't see their preferred method abandon at checkout."] },
  { cat: "checkout", test: (s) => s.payments.some((p) => /Klarna|Afterpay/.test(p)), pass: "Buy-now-pay-later available", fail: "No buy-now-pay-later option", pts: 1.2,
    action: ["Add Klarna or Afterpay", "BNPL raises average order value 20–30% in most niches.", "Medium", "Low", "Short-Term"] },
  { cat: "checkout", test: (s) => s.links.shipping, pass: "Shipping info page linked", fail: "Shipping info not easy to find", pts: 1.2,
    action: ["Show delivery times on product pages", "Shoppers want to know 'when will it arrive?' before paying.", "High", "Low", "Quick Win"] },
  // cx
  { cat: "cx", test: (s) => s.chat.length > 0, pass: "Live chat / messaging available", fail: "No live chat detected", pts: 2,
    strength: ["Live chat support", "Answering questions in real time rescues sales that would otherwise be lost."],
    weakness: ["No live chat or instant help", "Minor", "Shoppers with a quick question leave instead of emailing and waiting."],
    action: ["Add live chat with FAQ auto-replies", "Chat users convert at several times the rate of other visitors.", "Medium", "Low", "Short-Term"] },
  { cat: "cx", test: (s) => s.links.faq, pass: "FAQ / help center found", fail: "No FAQ page", pts: 1.5,
    action: ["Build an FAQ covering sizing, shipping and returns", "Handles objections 24/7 and cuts support tickets.", "Medium", "Low", "Quick Win"] },
  { cat: "cx", test: (s) => s.newsletter, pass: "Email capture present", fail: "No email signup found", pts: 1.5,
    strength: ["Email list building", "Capturing emails lets the store win back the 97% of visitors who don't buy on day one."],
    weakness: ["No email capture", "Important", "Every non-buying visitor is lost forever instead of becoming a future customer."],
    action: ["Add a welcome popup with a 10% first-order offer", "Email typically drives 20–30% of DTC revenue.", "High", "Low", "Quick Win"] },
  { cat: "cx", test: (s) => s.links.contact, pass: "Contact page linked", fail: "No contact page linked", pts: 1 },
  // social
  { cat: "social", test: (s) => s.socials.length >= 3, pass: "Linked to 3+ social platforms", fail: "Weak social media presence", pts: 2.5,
    strength: ["Active multi-channel social presence", "Social profiles act as proof the brand is alive and loved."],
    weakness: ["Weak social presence", "Important", "Shoppers check Instagram/TikTok to verify a brand; missing profiles feel risky."],
    action: ["Launch a TikTok + Instagram content plan (3 posts/week)", "Short-form video is the cheapest growth channel in DTC.", "High", "High", "Long-Term"] },
  { cat: "social", test: (s) => s.analytics.some((a) => /Pixel|Tag/.test(a)), pass: "Ad pixels installed for retargeting", fail: "No ad retargeting pixels", pts: 1.2,
    action: ["Install Meta and TikTok pixels", "Enables retargeting the visitors who leave without buying.", "Medium", "Low", "Quick Win"] },
  { cat: "social", test: (s) => s.links.blog, pass: "Blog / journal content", fail: "No blog or content hub", pts: 1.2,
    action: ["Start a niche blog with buying guides", "Content compounds into free Google traffic over months.", "Medium", "High", "Long-Term"] },
  { cat: "social", test: (s) => s.emailTools.length > 0, pass: "Email marketing platform connected", fail: "No email marketing tool detected", pts: 1,
    action: ["Set up abandoned-cart and welcome email flows", "Automated flows recover 5–10% of lost carts on autopilot.", "High", "Medium", "Short-Term"] },
];

const BASES: Record<CategoryKey, number> = {
  speed: 4.8, design: 5, mobile: 4.5, product: 4, pricing: 5, trust: 3.5, seo: 3.2, checkout: 4.5, cx: 3.5, social: 3,
};

/** Signals for a site we could not fetch: everything unknown/empty, never simulated.
 *  buildReport treats fetched=false as "not measured" — no strengths, weaknesses,
 *  actions or competitors are derived from these empty values. */
function emptySignals(url: string, domain: string): Signals {
  return {
    url, domain, fetched: false, responseMs: 0, htmlKb: 0, scriptCount: 0,
    title: "", description: "", h1: [], h2Count: 0, imgCount: 0, imgNoAlt: 0,
    hasViewport: false, hasCanonical: false, hasOgTags: false, structuredData: false, productSchema: false,
    lang: "unknown", currency: "Unknown", platform: "Not detected",
    payments: [], reviewApps: [], analytics: [], chat: [], emailTools: [], socials: [],
    links: { privacy: false, terms: false, returns: false, shipping: false, contact: false, faq: false, blog: false, about: false },
    newsletter: false, discounts: false, freeShipping: false, guarantee: false,
    https: url.startsWith("https://"),
    passwordProtected: false, isStore: false, favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
    siteName: domain.split(".")[0]!.replace(/^\w/, (c) => c.toUpperCase()), priceMedian: null, bodyText: "", linkCount: 0,
  };
}

function countryFromDomain(d: string) {
  const tld = d.split(".").pop() || "";
  const map: Record<string, string> = { uk: "United Kingdom", fr: "France", de: "Germany", dz: "Algeria", ca: "Canada", au: "Australia", es: "Spain", it: "Italy", nl: "Netherlands", ma: "Morocco", ae: "UAE", in: "India", us: "United States" };
  return map[tld] || (["com", "co", "shop", "store", "io"].includes(tld) ? "Not detected (global TLD)" : tld.toUpperCase());
}

const NOT_STORE_WARNING = "This doesn't look like an online store — scores may not apply";

function normalizeName(v: string): string {
  return v.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Registrable-domain label: gymshark for us.checkout.gymshark.com, example for shop.example.co.uk. */
function domainRoot(domain: string): string {
  const parts = domain.replace(/^www\./, "").split(".").filter(Boolean);
  if (parts.length >= 3 && ["co", "com", "org", "net", "ac", "gov", "edu"].includes(parts[parts.length - 2]!) && parts[parts.length - 1]!.length === 2) {
    return normalizeName(parts[parts.length - 3]!);
  }
  return normalizeName(parts[parts.length - 2] ?? parts[0] ?? "");
}

function competitorDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function buildReport(
  input: Signals | { url: string; domain: string },
  opts: { isDemo?: boolean; confidence?: Confidence; warnings?: string[]; createdAt?: string; country?: string | undefined; niche?: Niche | undefined } = {},
): Report {
  const s: Signals = "fetched" in input ? input : emptySignals(input.url, input.domain);
  const measured = s.fetched;
  const isStore = measured && s.isStore;
  const confidence: Confidence = !measured
    ? "Not measured"
    : (opts.confidence ?? (!isStore ? "Estimated" : s.bodyText.length > 800 ? "High" : "Medium"));
  const niche = opts.niche ?? detectNiche(`${s.domain} ${s.title} ${s.description} ${s.bodyText}`);
  const info = NICHES[niche];
  const storeName = s.siteName || s.domain;
  const warnings = [...(opts.warnings ?? [])];
  if (measured && !isStore && !warnings.includes(NOT_STORE_WARNING)) warnings.push(NOT_STORE_WARNING);

  const results = CHECKS.map((c) => ({ c, ok: measured && c.test(s) }));
  const totalPassed = results.filter((x) => x.ok).length;
  const categories: CategoryScore[] = CATEGORY_KEYS.map((key) => {
    const mine = results.filter((x) => x.c.cat === key);
    // Purely check-based: a fixed base plus points for checks that actually
    // passed. No random jitter — same signals always give the same score.
    let score = BASES[key];
    const evidence: Evidence[] = [];
    for (const { c, ok } of mine) {
      if (ok) score += c.pts;
      evidence.push(
        measured
          ? { status: ok ? "pass" : c.pts < 1.1 ? "warn" : "fail", text: ok ? c.pass : c.fail }
          : { status: "warn", text: `Not measured — homepage couldn't be fetched (${c.pass.toLowerCase()} unknown)` },
      );
    }
    if (measured && key === "social") score += Math.min(1.5, s.socials.length * 0.3);
    if (measured && key === "checkout") score += Math.min(1.2, s.payments.length * 0.25);
    if (measured && key === "speed" && s.responseMs > 1800) score -= 1;
    const sc = clamp(score);
    const passes = evidence.filter((e) => e.status === "pass").length;
    const summary = !measured
      ? "Not measured — the homepage couldn't be fetched, so this category wasn't checked."
      : sc >= 8.5
        ? `Best-in-class for ${info.label.toLowerCase()} stores — ${passes}/${evidence.length} checks passed.`
        : sc >= 7
          ? `Solid foundation with a few gaps to close (${passes}/${evidence.length} checks passed).`
          : sc >= 5
            ? `Noticeable gaps are costing sales here (${passes}/${evidence.length} checks passed).`
            : `A major weak spot — fixing this should be a top priority (${passes}/${evidence.length} checks passed).`;
    // An unfetched homepage gets no numeric score at all — not even a
    // placeholder — so it can never be read as the store's real result.
    return { key, label: CATEGORY_META[key].label, score: measured ? sc : null, weight: CATEGORY_META[key].weight, summary, evidence };
  });
  const overall = measured
    ? weightedOverall(categories.map((c) => ({ key: c.key, score: c.score ?? 0 })))
    : null;

  // Strengths, weaknesses and actions come only from checks that actually
  // passed or failed on a fetched store homepage — never padded to a quota,
  // and never drawn for a non-store or an unfetched site.
  const assessed = measured && isStore;
  const strengths: Strength[] = assessed
    ? results.filter((x) => x.ok && x.c.strength).map((x) => ({ category: x.c.cat, title: x.c.strength![0], why: x.c.strength![1] }))
    : [];

  const sevOrder = { Critical: 0, Important: 1, Minor: 2 };
  const weaknesses: Weakness[] = assessed
    ? results
        .filter((x) => !x.ok && x.c.weakness)
        .map((x) => ({ category: x.c.cat, title: x.c.weakness![0], severity: x.c.weakness![1], cost: x.c.weakness![2] }))
        .sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity])
    : [];

  const impactOrder = { High: 0, Medium: 1, Low: 2 };
  const tfOrder = { "Quick Win": 0, "Short-Term": 1, "Long-Term": 2 };
  const actions: Action[] = assessed
    ? results
        .filter((x) => !x.ok && x.c.action)
        .map((x) => {
          const [title, why, impact, effort, timeframe] = x.c.action!;
          return { category: x.c.cat, title, why, impact, effort, timeframe };
        })
        .sort((a, b) => tfOrder[a.timeframe] - tfOrder[b.timeframe] || impactOrder[a.impact] - impactOrder[b.impact])
    : [];

  const sorted = [...categories].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const top = sorted.slice(0, 2).map((c) => CATEGORY_META[c.key].short.toLowerCase());
  const low = sorted.slice(-2).map((c) => CATEGORY_META[c.key].short.toLowerCase());
  const summary = !measured
    ? `Not measured — couldn't fetch this store. ${storeName}'s homepage couldn't be fetched, so no score was calculated and nothing here is a finding about this site. Press Re-analyze to try the live fetch again.`
    : !isStore
      ? `${storeName} doesn't look like an online store: no cart, checkout or product signals were found on its homepage, so these store scores may not apply. The checks below only report what was actually found on the page (${totalPassed}/${results.length} passed).`
      : `${storeName} is a ${info.label.toLowerCase()} store on ${s.platform}. It does best on ${top[0]} and ${top[1]}, and weakest on ${low[0]} and ${low[1]}. ${totalPassed} of ${results.length} homepage checks passed${weaknesses[0] ? `; the most serious gap found is “${weaknesses[0].title.toLowerCase()}”` : ""}.`;

  const priceMedian = measured ? s.priceMedian : null;
  const position: Report["audits"]["pricing"]["position"] =
    priceMedian == null
      ? "Not detected"
      : priceMedian < info.priceBands[0]
        ? "Budget"
        : priceMedian > info.priceBands[1]
          ? "Premium"
          : "Average";

  const country = opts.country || countryFromDomain(s.domain);
  // Competitor scores are curated benchmark estimates, not live scans — and
  // the scanned store itself is never listed as its own competitor.
  const selfNames = new Set([normalizeName(storeName), domainRoot(s.domain)]);
  const seenCompetitors = new Set<string>();
  const competitors: Competitor[] = !assessed
    ? []
    : (localCompetitors(country, niche) ?? info.competitors)
        .filter(([name, url]) => {
          const cDomain = competitorDomain(url);
          if (cDomain && cDomain === s.domain.replace(/^www\./, "")) return false;
          if (selfNames.has(normalizeName(name))) return false;
          if (cDomain && selfNames.has(domainRoot(cDomain))) return false;
          const key = normalizeName(name);
          if (seenCompetitors.has(key)) return false;
          seenCompetitors.add(key);
          return true;
        })
        .map(([name, url, score, , price, strength]) => ({ name, url, nicheFit: info.label, score, price, strength }));

  const auditItem = (
    label: string,
    status: "pass" | "fail" | "warn",
    note?: string,
  ): { label: string; status: "pass" | "fail" | "warn"; note?: string } =>
    measured ? { label, status, ...(note ? { note } : {}) } : { label, status: "warn", note: "Not measured" };

  return {
    id: slugOf(s.domain),
    url: s.url,
    domain: s.domain,
    storeName,
    favicon: s.favicon,
    platform: s.platform,
    language: s.lang === "unknown" ? "Not detected" : s.lang.toUpperCase(),
    currency: s.currency === "Unknown" ? "Not detected" : s.currency,
    country,
    niche,
    nicheLabel: assessed ? info.label : measured ? "Not a store" : "Not detected",
    createdAt: opts.createdAt ?? new Date().toISOString(),
    confidence,
    isDemo: !!opts.isDemo,
    measured,
    isStore,
    warnings,
    overall,
    categories,
    summary,
    strengths: strengths.slice(0, 7),
    weaknesses: weaknesses.slice(0, 7),
    actions,
    audits: {
      seo: [
        auditItem("Title tag (25–65 chars)", s.title.length >= 25 && s.title.length <= 65 ? "pass" : s.title ? "warn" : "fail", s.title || "Missing"),
        auditItem("Meta description", s.description.length >= 70 ? "pass" : s.description ? "warn" : "fail"),
        auditItem("Single H1 heading", s.h1.length === 1 ? "pass" : s.h1.length > 1 ? "warn" : "fail", `${s.h1.length} H1 found`),
        auditItem("Subheadings (H2)", s.h2Count >= 3 ? "pass" : "warn", `${s.h2Count} H2 found`),
        auditItem(
          "Image alt text",
          s.imgCount > 0 && s.imgNoAlt === 0 ? "pass" : s.imgCount === 0 || s.imgNoAlt / Math.max(1, s.imgCount) < 0.2 ? "warn" : "fail",
          `${s.imgNoAlt} of ${s.imgCount} images missing alt`,
        ),
        auditItem("Structured data (JSON-LD)", s.structuredData ? "pass" : "fail"),
        auditItem("Canonical URL", s.hasCanonical ? "pass" : "warn"),
        auditItem("Open Graph tags", s.hasOgTags ? "pass" : "warn"),
        auditItem("Language declared", s.lang !== "unknown" ? "pass" : "warn"),
      ],
      speed: measured
        ? {
            responseTime: `${Math.round(s.responseMs)} ms`,
            htmlSize: `${s.htmlKb} KB HTML`,
            scriptCount: `${s.scriptCount} scripts`,
          }
        : { responseTime: "Not measured", htmlSize: "Not measured", scriptCount: "Not measured" },
      trust: [
        auditItem("SSL / HTTPS", s.https ? "pass" : "fail"),
        auditItem("Privacy policy", s.links.privacy ? "pass" : "fail"),
        auditItem("Terms of service", s.links.terms ? "pass" : "warn"),
        auditItem("Returns / refund policy", s.links.returns ? "pass" : "fail"),
        auditItem("Contact page", s.links.contact ? "pass" : "fail"),
        auditItem(
          "Social profile links",
          s.socials.length >= 2 ? "pass" : s.socials.length ? "warn" : "fail",
          s.socials.map((x) => x.platform).join(", ") || "None found",
        ),
        auditItem("Customer reviews", s.reviewApps.length ? "pass" : "fail", s.reviewApps.join(", ") || "None detected"),
      ],
      tech: {
        platform: s.platform,
        payments: measured ? s.payments : [],
        apps: measured ? [...s.reviewApps, ...s.chat, ...s.emailTools] : [],
        analytics: measured ? s.analytics : [],
      },
      social: ["Instagram", "TikTok", "Facebook", "Pinterest", "YouTube", "X / Twitter"].map((pl) => {
        const found = measured ? s.socials.find((x) => x.platform === pl) : undefined;
        return {
          platform: pl,
          found: !!found,
          url: found && /^https?:\/\//i.test(found.url) ? found.url : "",
        };
      }),
      pricing: {
        position,
        note:
          priceMedian == null
            ? "No prices were detected on the homepage, so pricing position was not measured."
            : `Typical listed price detected on the homepage ≈ ${priceMedian.toFixed(0)}. ${info.label} stores usually range ${info.priceBands[0]}–${info.priceBands[1]}, which puts this store in the ${position.toLowerCase()} band.`,
      },
    },
    copy: assessed
      ? [
          {
            label: "Homepage headline",
            before: s.h1[0] && s.h1[0].length < 90 ? s.h1[0] : s.h1[0] ? s.h1[0].slice(0, 90) : "(No headline found on homepage)",
            after: info.copy.headline[1],
          },
        ]
      : [],
    competitors,
  };
}
