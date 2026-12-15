export type CategoryKey =
  | "speed"
  | "design"
  | "mobile"
  | "product"
  | "pricing"
  | "trust"
  | "seo"
  | "checkout"
  | "cx"
  | "social";

export type Confidence = "High" | "Medium" | "Estimated" | "Not measured";
export type Niche = "fashion" | "beauty" | "tech" | "home" | "fitness" | "jewelry" | "pets" | "food" | "general";

export interface Signals {
  url: string;
  domain: string;
  fetched: boolean;
  status?: number;
  responseMs: number;
  htmlKb: number;
  scriptCount: number;
  title: string;
  description: string;
  h1: string[];
  h2Count: number;
  imgCount: number;
  imgNoAlt: number;
  hasViewport: boolean;
  hasCanonical: boolean;
  hasOgTags: boolean;
  structuredData: boolean;
  productSchema: boolean;
  lang: string;
  currency: string;
  platform: string;
  payments: string[];
  reviewApps: string[];
  analytics: string[];
  chat: string[];
  emailTools: string[];
  socials: { platform: string; url: string }[];
  links: {
    privacy: boolean;
    terms: boolean;
    returns: boolean;
    shipping: boolean;
    contact: boolean;
    faq: boolean;
    blog: boolean;
    about: boolean;
  };
  newsletter: boolean;
  discounts: boolean;
  freeShipping: boolean;
  guarantee: boolean;
  https: boolean;
  passwordProtected: boolean;
  isStore: boolean;
  favicon: string;
  siteName: string;
  priceMedian: number | null;
  bodyText: string;
  /** Number of hrefs found on the page — used to spot thin/redirect pages. */
  linkCount: number;
}

export interface Evidence {
  status: "pass" | "fail" | "warn";
  text: string;
}

export interface CategoryScore {
  key: CategoryKey;
  label: string;
  /** Null when the homepage couldn't be fetched — never a placeholder number. */
  score: number | null;
  weight: number;
  summary: string;
  evidence: Evidence[];
}

export interface Strength {
  category: CategoryKey;
  title: string;
  why: string;
}

export interface Weakness {
  category: CategoryKey;
  title: string;
  severity: "Critical" | "Important" | "Minor";
  cost: string;
}

export interface Action {
  category: CategoryKey;
  title: string;
  why: string;
  impact: "High" | "Medium" | "Low";
  effort: "Low" | "Medium" | "High";
  timeframe: "Quick Win" | "Short-Term" | "Long-Term";
}

export interface Competitor {
  name: string;
  url: string;
  nicheFit: string;
  /** Benchmark estimate from our curated list — not a live scan of that store. */
  score: number;
  price: "Budget" | "Average" | "Premium";
  strength: string;
}

export interface AuditItem {
  label: string;
  status: "pass" | "fail" | "warn";
  note?: string | undefined;
}

export interface Report {
  id: string;
  url: string;
  domain: string;
  storeName: string;
  favicon: string;
  platform: string;
  language: string;
  currency: string;
  country: string;
  niche: Niche;
  nicheLabel: string;
  createdAt: string;
  confidence: Confidence;
  isDemo: boolean;
  /** False when the homepage couldn't be fetched at all: no score was calculated. */
  measured: boolean;
  /** False when the fetched homepage shows no store signals (no cart, checkout, products…). */
  isStore: boolean;
  warnings: string[];
  /** Null when not measured — the UI shows "Not measured", never a placeholder score. */
  overall: number | null;
  categories: CategoryScore[];
  summary: string;
  strengths: Strength[];
  weaknesses: Weakness[];
  actions: Action[];
  audits: {
    seo: AuditItem[];
    /** Only values actually measured during the fetch; "Not measured" when the fetch failed. */
    speed: { responseTime: string; htmlSize: string; scriptCount: string };
    trust: AuditItem[];
    tech: { platform: string; payments: string[]; apps: string[]; analytics: string[] };
    /** Only whether a profile link was found on the homepage, plus that link. No follower/activity data. */
    social: { platform: string; found: boolean; url: string }[];
    pricing: { position: "Budget" | "Average" | "Premium" | "Not detected"; note: string };
  };
  copy: { label: string; before: string; after: string }[];
  competitors: Competitor[];
}
