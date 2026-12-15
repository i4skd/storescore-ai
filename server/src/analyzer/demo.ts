import type { Report, Signals } from "./types";
import { buildReport } from "./engine";

const base = (o: Partial<Signals> & Pick<Signals, "url" | "domain">): Signals => ({
  fetched: true, responseMs: 520, htmlKb: 310, scriptCount: 32, title: "", description: "", h1: [], h2Count: 6,
  imgCount: 28, imgNoAlt: 3, hasViewport: true, hasCanonical: true, hasOgTags: true, structuredData: true, productSchema: true,
  lang: "en", currency: "USD", platform: "Shopify", payments: [], reviewApps: [], analytics: [], chat: [], emailTools: [], socials: [],
  links: { privacy: true, terms: true, returns: true, shipping: true, contact: true, faq: true, blog: false, about: true },
  newsletter: true, discounts: true, freeShipping: true, guarantee: false, https: true, passwordProtected: false, isStore: true,
  favicon: "", siteName: "", priceMedian: null, bodyText: "x".repeat(1000), linkCount: 80, ...o,
});

const DEMO_SIGNALS: Signals[] = [
  base({
    url: "https://nordwear-studio.com", domain: "nordwear-studio.com", siteName: "Nordwear Studio",
    title: "Nordwear Studio — Minimal Scandinavian Apparel", description: "Organic cotton essentials and Scandinavian-designed outerwear. Free shipping over $75 and 30-day returns.",
    h1: ["Quiet essentials, built for every season"], payments: ["Shop Pay", "PayPal", "Apple Pay", "Visa / Mastercard"],
    reviewApps: ["Judge.me"], analytics: ["Google Analytics", "Meta Pixel"], emailTools: ["Klaviyo"],
    socials: [{ platform: "Instagram", url: "" }, { platform: "Pinterest", url: "" }, { platform: "TikTok", url: "" }],
    priceMedian: 68, bodyText: "apparel clothing wear jacket denim tee fashion outerwear ".repeat(30),
  }),
  base({
    url: "https://glowritual.co", domain: "glowritual.co", siteName: "Glow Ritual",
    title: "Glow Ritual | Clean Skincare & Serums", description: "Vegan, dermatologist-tested skincare. Vitamin C serums, SPF and barrier creams for glowing skin.",
    h1: ["Skin that glows from within"], responseMs: 1450, htmlKb: 620, scriptCount: 58, imgNoAlt: 14,
    payments: ["Shop Pay", "PayPal", "Afterpay", "Visa / Mastercard", "Apple Pay"], reviewApps: ["Okendo"],
    analytics: ["Google Analytics", "Meta Pixel", "TikTok Pixel"], chat: ["Gorgias"], emailTools: ["Klaviyo"],
    socials: [{ platform: "Instagram", url: "" }, { platform: "TikTok", url: "" }, { platform: "YouTube", url: "" }, { platform: "Facebook", url: "" }],
    links: { privacy: true, terms: true, returns: true, shipping: true, contact: true, faq: true, blog: true, about: true },
    guarantee: true, priceMedian: 38, bodyText: "skincare serum skin glow beauty spf cosmetic ".repeat(30),
  }),
  base({
    url: "https://voltgear.shop", domain: "voltgear.shop", siteName: "VoltGear", platform: "WooCommerce",
    title: "VoltGear", description: "", h1: [], hasCanonical: false, productSchema: false, structuredData: false, responseMs: 1950,
    htmlKb: 840, scriptCount: 71, imgNoAlt: 22, imgCount: 30, payments: ["PayPal", "Stripe"], reviewApps: [],
    analytics: ["Google Analytics"], socials: [{ platform: "Facebook", url: "" }], newsletter: false, freeShipping: false,
    links: { privacy: true, terms: false, returns: false, shipping: true, contact: true, faq: false, blog: false, about: false },
    priceMedian: 45, bodyText: "tech gadget charger usb wireless phone case cable headphone ".repeat(30),
  }),
];

export const DEMO_STORES = [
  { domain: "nordwear-studio.com", name: "Nordwear Studio", niche: "Fashion" },
  { domain: "glowritual.co", name: "Glow Ritual", niche: "Beauty" },
  { domain: "voltgear.shop", name: "VoltGear", niche: "Tech gadgets" },
];

export function getDemoReport(
  id: string,
  opts: { country?: string | undefined; niche?: Report["niche"] | undefined } = {},
): Report | null {
  const s = DEMO_SIGNALS.find((d) => d.domain.replace(/[^a-z0-9]+/gi, "-") === id || d.domain === id);
  if (!s) return null;
  return buildReport(
    { ...s, favicon: "" },
    { isDemo: true, confidence: "High", createdAt: "2026-10-28T10:00:00.000Z", country: opts.country, niche: opts.niche },
  );
}
