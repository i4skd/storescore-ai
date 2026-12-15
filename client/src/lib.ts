import { api, type ApiResponse } from "./api";

export type Report = ApiResponse<typeof api, "scanStore">["report"];
export type Category = Report["categories"][number];
export type HistoryEntry = ApiResponse<typeof api, "listHistory">["entries"][number];
export type ScanOptions = ApiResponse<typeof api, "getScanOptions">;

/** Short radar labels, mirroring the analyzer's CATEGORY_META shorts. */
export const CATEGORY_SHORT: Record<Category["key"], string> = {
  speed: "Speed",
  design: "Design",
  mobile: "Mobile",
  product: "Product",
  pricing: "Pricing",
  trust: "Trust",
  seo: "SEO",
  checkout: "Checkout",
  cx: "Support",
  social: "Social",
};

export function scoreLabel(s: number): "Excellent" | "Good" | "Needs Work" | "Poor" {
  if (s >= 8.5) return "Excellent";
  if (s >= 7) return "Good";
  if (s >= 5) return "Needs Work";
  return "Poor";
}

/** Hex tone for a 0–10 score, used by charts and inline styles. */
export function scoreHex(s: number): string {
  if (s >= 7) return "#3ddc84";
  if (s >= 5) return "#f5b83d";
  return "#ef6461";
}

export function scoreToneClass(s: number): string {
  if (s >= 7) return "text-[#3ddc84]";
  if (s >= 5) return "text-[#f5b83d]";
  return "text-[#ef6461]";
}
