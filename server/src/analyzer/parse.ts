import type { Signals } from "./types";

export function normalizeUrl(input: string): string | null {
  let v = (input || "").trim();
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  try {
    const u = new URL(v);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return null;
    let out = `${u.protocol}//${u.hostname.toLowerCase()}${u.pathname}`;
    out = out.replace(/\/+$/, "");
    return out;
  } catch {
    return null;
  }
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function slugOf(domain: string) {
  return domain.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
}

/** Registrable root domain: gymshark.com for us.checkout.gymshark.com,
 *  example.co.uk for shop.example.co.uk. Accepts a hostname or a full URL. */
export function rootDomainOf(hostOrUrl: string): string {
  let host = hostOrUrl.trim().toLowerCase();
  try {
    host = new URL(host).hostname.toLowerCase();
  } catch {
    host = host.split("/")[0] ?? host;
  }
  const parts = host.replace(/^www\./, "").split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const secondLast = parts[parts.length - 2]!;
  const last = parts[parts.length - 1]!;
  if (last.length === 2 && ["co", "com", "org", "net", "ac", "gov", "edu"].includes(secondLast)) {
    return parts.slice(-3).join(".");
  }
  return parts.slice(-2).join(".");
}

const has = (html: string, re: RegExp) => re.test(html);

/** Decode HTML entities (&amp; → &, &#39; → ', &#x27; → ', …) in extracted text. */
export function decodeEntities(s: string): string {
  const named: Record<string, string> = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
    copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–",
    lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", eacute: "é", egrave: "è",
  };
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (whole, body: string) => {
    if (body.startsWith("#x") || body.startsWith("#X")) {
      const n = parseInt(body.slice(2), 16);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    if (body.startsWith("#")) {
      const n = parseInt(body.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return named[body.toLowerCase()] ?? whole;
  });
}

function detectPlatform(h: string): string {
  if (/cdn\.shopify\.com|Shopify\.theme|myshopify\.com/i.test(h)) return "Shopify";
  if (/woocommerce/i.test(h)) return "WooCommerce";
  if (/static\.wixstatic|wix\.com|_wixCIDX/i.test(h)) return "Wix";
  if (/Magento|mage\/cookies|requirejs-config/i.test(h)) return "Magento";
  if (/bigcommerce/i.test(h)) return "BigCommerce";
  if (/squarespace/i.test(h)) return "Squarespace";
  if (/prestashop/i.test(h)) return "PrestaShop";
  if (/demandware|salesforce commerce/i.test(h)) return "Salesforce Commerce";
  if (/webflow/i.test(h)) return "Webflow";
  if (/wp-content/i.test(h)) return "WordPress";
  return "Custom";
}

function detectCurrency(h: string): string {
  const m = h.match(/"currency(?:Code)?"\s*:\s*"([A-Z]{3})"/) || h.match(/Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/);
  if (m) return m[1]!;
  if (/€\s?\d/.test(h)) return "EUR";
  if (/£\s?\d/.test(h)) return "GBP";
  if (/\$\s?\d/.test(h)) return "USD";
  if (/\d\s?(DA|DZD)\b/.test(h)) return "DZD";
  return "Unknown";
}

function list(h: string, map: [string, RegExp][]) {
  return map.filter(([, re]) => re.test(h)).map(([n]) => n);
}

export function parseHtml(url: string, html: string, responseMs: number, status: number): Signals {
  const h = html;
  const lower = h.toLowerCase();
  const pick = (re: RegExp) => decodeEntities(h.match(re)?.[1] || "").replace(/\s+/g, " ").trim();
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const description =
    pick(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    pick(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const h1 = [...h.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)]
    .map((m) => decodeEntities(m[1]!.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const imgs = [...h.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgNoAlt = imgs.filter((t) => !/\balt=["'][^"']+["']/i.test(t)).length;
  const rawHrefs = [...h.matchAll(/href=["']([^"']+)["']/gi)].map((m) => decodeEntities(m[1]!));
  const hrefs = rawHrefs.map((x) => x.toLowerCase());
  const linkHas = (re: RegExp) => hrefs.some((x) => re.test(x));
  const socialsMap: [string, RegExp][] = [
    ["Instagram", /instagram\.com\//],
    ["TikTok", /tiktok\.com\//],
    ["Facebook", /facebook\.com\//],
    ["Pinterest", /pinterest\.[a-z.]+\//],
    ["YouTube", /youtube\.com\//],
    ["X / Twitter", /(^|[/.])(twitter|x)\.com\//],
  ];
  const socials = socialsMap
    .map(([p, re]) => {
      const found = rawHrefs.find((x) => re.test(x.toLowerCase())) || "";
      const url = found.startsWith("//") ? `https:${found}` : found;
      return { platform: p, url: /^https?:\/\//i.test(url) ? url : "" };
    })
    .filter((s) => s.url);
  const prices = [...h.matchAll(/[$€£]\s?(\d{1,4}(?:[.,]\d{2})?)/g)]
    .map((m) => parseFloat(m[1]!.replace(",", ".")))
    .filter((n) => n > 1 && n < 5000)
    .sort((a, b) => a - b);
  const platform = detectPlatform(h);
  const bodyText = decodeEntities(
    h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .slice(0, 4000);
  const ogSite = pick(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']*)["']/i);
  const domain = domainOf(url);
  const iconHref = pick(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i);
  let favicon = "";
  try {
    favicon = iconHref ? new URL(iconHref, url).toString() : `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  } catch {
    favicon = "";
  }
  const isStore =
    platform !== "Custom" && platform !== "WordPress" && platform !== "Webflow"
      ? true
      : /add to cart|add to bag|checkout|\/cart|\/products?\/|shop now|in stock/i.test(h) ||
        /"@type"\s*:\s*"Product"/i.test(h);

  return {
    url,
    domain,
    fetched: true,
    status,
    responseMs,
    htmlKb: Math.round(h.length / 1024),
    scriptCount: (h.match(/<script\b/gi) || []).length,
    title,
    description,
    h1,
    h2Count: (h.match(/<h2\b/gi) || []).length,
    imgCount: imgs.length,
    imgNoAlt,
    hasViewport: has(h, /<meta[^>]+name=["']viewport["']/i),
    hasCanonical: has(h, /rel=["']canonical["']/i),
    hasOgTags: has(h, /property=["']og:/i),
    structuredData: has(h, /application\/ld\+json/i),
    productSchema: has(h, /"@type"\s*:\s*"Product"/i),
    lang: pick(/<html[^>]+lang=["']([^"']+)["']/i) || "unknown",
    currency: detectCurrency(h),
    platform,
    payments: list(lower, [
      ["Shop Pay", /shop pay|shopify_pay|shop-pay/],
      ["PayPal", /paypal/],
      ["Apple Pay", /apple.?pay/],
      ["Google Pay", /google.?pay|gpay/],
      ["Klarna", /klarna/],
      ["Afterpay", /afterpay|clearpay/],
      ["Stripe", /stripe/],
      ["Visa / Mastercard", /visa|mastercard/],
    ]),
    reviewApps: list(lower, [
      ["Judge.me", /judge\.me|judgeme/],
      ["Yotpo", /yotpo/],
      ["Loox", /loox/],
      ["Okendo", /okendo/],
      ["Trustpilot", /trustpilot/],
      ["Stamped", /stamped\.io/],
      ["Reviews.io", /reviews\.io/],
    ]),
    analytics: list(lower, [
      ["Google Analytics", /gtag\(|googletagmanager|google-analytics/],
      ["Meta Pixel", /fbq\(|connect\.facebook\.net/],
      ["TikTok Pixel", /analytics\.tiktok/],
      ["Hotjar", /hotjar/],
      ["Pinterest Tag", /pintrk/],
    ]),
    chat: list(lower, [
      ["Tidio", /tidio/],
      ["Intercom", /intercom/],
      ["Gorgias", /gorgias/],
      ["Zendesk", /zendesk|zopim/],
      ["Shopify Inbox", /shopify-chat|inbox\.shopify/],
      ["WhatsApp", /wa\.me\/|whatsapp/],
    ]),
    emailTools: list(lower, [
      ["Klaviyo", /klaviyo/],
      ["Mailchimp", /mailchimp|list-manage/],
      ["Omnisend", /omnisend/],
      ["Privy", /privy/],
    ]),
    socials,
    links: {
      privacy: linkHas(/privacy/),
      terms: linkHas(/terms|conditions|tos/),
      returns: linkHas(/return|refund/),
      shipping: linkHas(/shipping|delivery/),
      contact: linkHas(/contact/),
      faq: linkHas(/faq|help/),
      blog: linkHas(/blog|journal|news|stories/),
      about: linkHas(/about|our-story/),
    },
    newsletter: /type=["']email["']/i.test(h) || /newsletter|subscribe/i.test(h),
    discounts: /\d{1,2}\s?% off|sale|discount|promo/i.test(bodyText),
    freeShipping: /free (shipping|delivery)/i.test(bodyText),
    guarantee: /guarantee|money.?back|warranty|risk.?free/i.test(bodyText),
    https: url.startsWith("https://"),
    passwordProtected: /form[^>]+action=["'][^"']*\/password/i.test(h) || /opening soon.*password/i.test(bodyText),
    isStore,
    favicon,
    siteName:
      ogSite ||
      title.split(/[|–—-]/)[0]!.trim() ||
      (rootDomainOf(domain).split(".")[0] ?? domain).replace(/^\w/, (c) => c.toUpperCase()),
    priceMedian: prices.length ? prices[Math.floor(prices.length / 2)]! : null,
    bodyText,
    linkCount: rawHrefs.length,
  };
}
