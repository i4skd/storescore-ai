import { useState, type ReactNode } from "react";
import {
PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer,
Bar, BarChart, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import {
AlertTriangle, Check, X, Minus, Mail, RefreshCw, Radio, ArrowLeft, Trophy, Download,
} from "lucide-react";
import { Gauge, ScorePill } from "./score";
import { CATEGORY_SHORT, scoreHex, type Report } from "../lib";

type AuditStatus = "pass" | "fail" | "warn";

type PdfLine = { text: string; size: number; bold: boolean; gap: number };

function sanitizePdfText(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00B7/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u2713/g, "Pass")
    .replace(/\u2717/g, "Fail")
    .replace(/[^\x20-\x7E]/g, "-");
}

function escapePdfText(s: string): string {
  return sanitizePdfText(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text).replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  const words = clean.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (w.length > maxChars) {
      if (cur) { lines.push(cur); cur = ""; }
      for (let i = 0; i < w.length; i += maxChars) lines.push(w.slice(i, i + maxChars));
      continue;
    }
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxChars) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

function buildPdfLines(r: Report, rank: number, totalRanked: number): PdfLine[] {
  const lines: PdfLine[] = [];
  const add = (text: string, size = 10, bold = false, gap = 2) => lines.push({ text, size, bold, gap });
  const addWrapped = (text: string, size = 10, bold = false, gap = 2, indent = "") => {
    const max = Math.max(30, Math.floor(495 / (size * 0.52)) - indent.length);
    wrapText(text, max).forEach((part, i) => add(`${i === 0 ? indent : indent}${part}`, size, bold, i === 0 ? gap : 1));
  };
  const heading = (text: string) => { add("", 6, false, 6); add(text.toUpperCase(), 13, true, 4); };
  const statusMark = (s: string) => (s === "pass" ? "Pass" : s === "fail" ? "Fail" : "Check");
  const dateStr = new Date(r.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  add("STORESCORE AI LIVE - STORE REPORT", 9, true, 6);
  wrapText(r.storeName, 38).forEach((p) => add(p, 22, true, 2));
  addWrapped(`${r.domain} - ${r.platform} - ${r.nicheLabel} - ${r.country} - ${r.currency} - ${dateStr}`, 10, false, 2);
  addWrapped(`Confidence: ${r.confidence}${r.isDemo ? " - Sample store" : ""}${r.warnings.length ? ` - ${r.warnings.join(" ")}` : ""}`, 9, false, 8);
  add(
    r.overall == null
      ? "Overall score: Not measured - couldn't fetch this store"
      : `Overall score: ${r.overall.toFixed(1)} / 10`,
    16,
    true,
    2,
  );
  if (r.competitors.length > 0) add(`Ranked #${rank} of ${totalRanked} in ${r.nicheLabel.toLowerCase()} (competitor scores are benchmark estimates, not live scans)`, 10, false, 6);

  heading("Summary");
  addWrapped(r.summary, 10, false, 2);

  heading("Category scores");
  for (const c of r.categories) {
    add(`${c.label}: ${c.score == null ? "Not measured" : `${c.score.toFixed(1)} / 10`}`, 11, true, 5);
    addWrapped(c.summary, 10, false, 1, "  ");
    for (const e of c.evidence) addWrapped(`[${statusMark(e.status)}] ${e.text}`, 9, false, 1, "  - ");
  }

  heading("Strengths");
  if (!r.strengths.length) addWrapped("None assessed from the checks that ran.", 10, false, 2);
  for (const s of r.strengths) { addWrapped(s.title, 10, true, 4, "- "); addWrapped(s.why, 10, false, 1, "  "); }

  heading("Weaknesses");
  if (!r.weaknesses.length) addWrapped("None assessed from the checks that ran.", 10, false, 2);
  for (const w of r.weaknesses) { addWrapped(`[${w.severity}] ${w.title}`, 10, true, 4, "- "); addWrapped(w.cost, 10, false, 1, "  "); }

  heading("Action plan - fixes in order");
  for (const tf of ["Quick Win", "Short-Term", "Long-Term"] as const) {
    const items = r.actions.filter((a) => a.timeframe === tf);
    if (!items.length) continue;
    add(tf, 11, true, 5);
    for (const a of items) {
      addWrapped(a.title, 10, true, 3, "- ");
      addWrapped(a.why, 10, false, 1, "  ");
      add(`  Impact ${a.impact} - Effort ${a.effort}`, 9, false, 1);
    }
  }

  heading("Competitor ranking (benchmark estimates, not live scans)");
  if (!r.competitors.length) addWrapped("No competitor benchmark for this report.", 10, false, 2);
  addWrapped(`${r.storeName} (you): ${r.overall == null ? "Not measured" : `${r.overall.toFixed(1)} / 10`} - Price ${r.audits.pricing.position}`, 10, true, 3, "- ");
  for (const c of r.competitors) {
    addWrapped(`${c.name}: ${c.score.toFixed(1)} / 10 (benchmark estimate) - Price ${c.price}`, 10, false, 3, "- ");
    addWrapped(c.strength, 9, false, 1, "  ");
  }

  heading("SEO audit");
  for (const a of r.audits.seo) { addWrapped(`[${statusMark(a.status)}] ${a.label}`, 10, false, 2, "- "); if (a.note) addWrapped(a.note, 9, false, 1, "  "); }
  heading("Trust audit");
  for (const a of r.audits.trust) { addWrapped(`[${statusMark(a.status)}] ${a.label}`, 10, false, 2, "- "); if (a.note) addWrapped(a.note, 9, false, 1, "  "); }

  heading("Speed & tech (measured values only)");
  addWrapped(`Server response time: ${r.audits.speed.responseTime}`, 10, false, 2);
  addWrapped(`HTML size: ${r.audits.speed.htmlSize} - Scripts: ${r.audits.speed.scriptCount}`, 10, false, 2);
  addWrapped(`Traffic: Not measured - Domain age: Not measured`, 10, false, 2);
  addWrapped(`Platform: ${r.audits.tech.platform}`, 10, false, 2);
  addWrapped(`Payments: ${r.audits.tech.payments.join(", ") || "-"}`, 10, false, 2);
  addWrapped(`Apps: ${r.audits.tech.apps.join(", ") || "-"}`, 10, false, 2);
  addWrapped(`Analytics: ${r.audits.tech.analytics.join(", ") || "-"}`, 10, false, 2);
  addWrapped(`Pricing position: ${r.audits.pricing.position} - ${r.audits.pricing.note}`, 10, false, 2);

  heading("Social presence");
  for (const s of r.audits.social) addWrapped(`${s.platform}: ${s.found ? `Found${s.url ? ` - ${s.url}` : ""}` : "Not found"}`, 10, false, 2, "- ");

  if (r.copy.length > 0) {
    heading("Copy rewrites");
    for (const c of r.copy) {
      add(c.label, 10, true, 4);
      addWrapped(`Before: ${c.before || "(missing)"}`, 10, false, 1, "  ");
      addWrapped(`After: ${c.after}`, 10, false, 1, "  ");
    }
  }

  add("", 10, false, 8);
  addWrapped(`Generated by StoreScore AI Live on ${dateStr} for ${r.domain}. Competitor scores are benchmark estimates, not live scans. Traffic, domain age and follower counts are not measured.`, 8, false, 2);
  return lines;
}

function buildReportPdfBlob(r: Report, rank: number, totalRanked: number): Blob {
  const allLines = buildPdfLines(r, rank, totalRanked);
  // Paginate: A4 595x842, margins 50, top 792, bottom 50
  const pages: PdfLine[][] = [];
  let current: PdfLine[] = [];
  let y = 792;
  for (const line of allLines) {
    const h = line.size * 1.35 + line.gap;
    if (y - h < 50 && current.length > 0) { pages.push(current); current = []; y = 792; }
    current.push(line);
    y -= h;
  }
  if (current.length) pages.push(current);
  if (!pages.length) pages.push([]);

  const fontF1Id = 3 + pages.length * 2;
  const fontF2Id = fontF1Id + 1;
  const objects: string[] = [];
  objects[1] = `<< /Type /Catalog /Pages 2 0 R >>`;
  const kids = pages.map((_, i) => `${3 + i * 2} 0 R`).join(" ");
  objects[2] = `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`;
  pages.forEach((pageLines, idx) => {
    const pageId = 3 + idx * 2;
    const contentId = pageId + 1;
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontF1Id} 0 R /F2 ${fontF2Id} 0 R >> >> /Contents ${contentId} 0 R >>`;
    let stream = "";
    let py = 792;
    for (const line of pageLines) {
      const h = line.size * 1.35 + line.gap;
      py -= h;
      if (!line.text) continue;
      const font = line.bold ? "F2" : "F1";
      stream += `BT /${font} ${line.size} Tf 50 ${py.toFixed(1)} Td (${escapePdfText(line.text)}) Tj ET\n`;
    }
    objects[contentId] = `<< /Length ${stream.length} >>\nstream\n${stream}endstream`;
  });
  objects[fontF1Id] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`;
  objects[fontF2Id] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`;

  const maxId = fontF2Id;
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let i = 1; i <= maxId; i++) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objects[i] ?? "<<>>"}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= maxId; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

function downloadReportFile(r: Report, rank: number, totalRanked: number) {
  const blob = buildReportPdfBlob(r, rank, totalRanked);
  const url = URL.createObjectURL(blob);
  const safe = r.domain.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "store";
  const a = document.createElement("a");
  a.href = url;
  a.download = `storescore-report-${safe}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function StatusIcon({ s }: { s: AuditStatus }) {
  return s === "pass" ? (
    <Check className="h-4 w-4 shrink-0 text-[#3ddc84]" />
  ) : s === "fail" ? (
    <X className="h-4 w-4 shrink-0 text-[#ef6461]" />
  ) : (
    <Minus className="h-4 w-4 shrink-0 text-[#f5b83d]" />
  );
}

function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 ${className}`}>
      {title && (
        <h2 className="mb-4 font-mono text-xs uppercase tracking-widest text-[var(--dim)]">{title}</h2>
      )}
      {children}
    </section>
  );
}

export function ConfidenceBanner({ report }: { report: Report }) {
  if (!report.measured) {
    return (
      <div className="flex gap-3 rounded-xl border border-[#ef6461]/40 bg-[#ef6461]/10 p-4 text-sm" role="alert">
        <AlertTriangle className="h-5 w-5 shrink-0 text-[#ef6461]" />
        <div>
          <b>Not measured — couldn't fetch this store.</b>{" "}
          {report.warnings.join(" ")}{" "}
          No score was calculated, so there is no result to show for this store yet. Press
          Re-analyze to try the live fetch again.
        </div>
      </div>
    );
  }
  const notStore = report.warnings.some((w) => w.includes("doesn't look like an online store"));
  if (notStore) {
    return (
      <div className="flex gap-3 rounded-xl border border-[#ef6461]/40 bg-[#ef6461]/10 p-4 text-sm" role="alert">
        <AlertTriangle className="h-5 w-5 shrink-0 text-[#ef6461]" />
        <div>
          <b>This doesn't look like an online store — scores may not apply.</b> No cart, checkout or
          product signals were found on this homepage, so this is not assessed as a store. Confidence:
          Estimated. The checks below only report what was actually found on the page.
        </div>
      </div>
    );
  }
  if (report.isDemo) {
    return (
      <div className="flex gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
        <Radio className="h-5 w-5 shrink-0 text-[var(--accent)]" />
        <div>
          <b>Sample store.</b> This is one of the built-in demo stores, scored from sample data so you
          can see a full report. Scan a real store address for a live report.
        </div>
      </div>
    );
  }
  if (report.confidence === "Estimated") {
    return (
      <div className="flex gap-3 rounded-xl border border-[#f5b83d]/40 bg-[#f5b83d]/10 p-4 text-sm">
        <AlertTriangle className="h-5 w-5 shrink-0 text-[#f5b83d]" />
        <div>
          <b>Confidence: Estimated.</b>{" "}
          {report.warnings.join(" ") ||
            "The store returned a limited page to our scanner, so some checks may be false negatives."}{" "}
          Press Re-analyze to try the live fetch again.
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-3 rounded-xl border border-[#3ddc84]/40 bg-[#3ddc84]/10 p-4 text-sm">
      <Radio className="h-5 w-5 shrink-0 text-[#3ddc84]" />
      <div>
        <b>Live scan — Confidence: {report.confidence}.</b> Our server fetched this store's homepage
        just now and scored what it actually found: its title, headings, images, payments, policies
        and social links. Competitor scores are benchmark estimates, not live scans. Traffic, domain age and follower counts are not measured.
      </div>
    </div>
  );
}

export function ReportView({
  report,
  onBack,
  onReanalyze,
  reanalyzing,
  onCompare,
}: {
  report: Report;
  onBack: () => void;
  onReanalyze: () => void;
  reanalyzing: boolean;
  onCompare: () => void;
}) {
  const [email, setEmail] = useState("");
  const [faviconOk, setFaviconOk] = useState(true);
  const r = report;
  const radar = r.categories.map((c) => ({ k: CATEGORY_SHORT[c.key], v: c.score ?? 0 }));
  const ranking =
    r.overall == null
      ? []
      : [
          ...r.competitors.map((c) => ({ name: c.name, score: c.score, me: false })),
          { name: r.storeName, score: r.overall, me: true },
        ].sort((a, b) => b.score - a.score);
  const rank = ranking.findIndex((x) => x.me) + 1;
  const mailto = `mailto:${email}?subject=${encodeURIComponent(
    `StoreScore report: ${r.storeName} (${r.overall == null ? "Not measured" : `${r.overall}/10`})`,
  )}&body=${encodeURIComponent(`${r.summary}\n\nScanned with StoreScore AI Live.`)}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Back to scanner"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-alt)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          {r.favicon && faviconOk && (
            <img
              src={r.favicon}
              alt=""
              onError={() => setFaviconOk(false)}
              className="h-10 w-10 shrink-0 rounded-md bg-[var(--surface-alt)]"
            />
          )}
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-extrabold sm:text-3xl">{r.storeName}</h1>
            <div className="truncate font-mono text-xs text-[var(--dim)]">
              {r.domain} · {r.platform} · {r.nicheLabel} · {r.country} · {r.currency} ·{" "}
              {new Date(r.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.measured && (
            <button
              onClick={() => downloadReportFile(r, rank, ranking.length)}
              aria-label="Download report"
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--on-accent)] hover:opacity-90"
            >
              <Download className="h-4 w-4" /> Download report
            </button>
          )}
          <button
            onClick={onReanalyze}
            disabled={reanalyzing}
            className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--surface-alt)] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${reanalyzing ? "animate-spin" : ""}`} /> Re-analyze
          </button>
          <button
            onClick={onCompare}
            className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] px-3 py-2 text-sm font-bold hover:bg-[var(--surface-alt)]"
          >
            <Trophy className="h-4 w-4" /> Compare
          </button>
        </div>
      </div>

      <ConfidenceBanner report={r} />

      {!r.measured && (
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="flex flex-col items-center justify-center">
            <Gauge score={null} size={230} />
          </Card>
          <Card title="Not measured" className="md:col-span-2">
            <p className="font-display text-xl font-extrabold">
              Not measured — couldn't fetch this store
            </p>
            <p className="mt-2 leading-relaxed text-[var(--dim)]">{r.summary}</p>
            <p className="mt-2 text-sm text-[var(--dim)]">
              We tried the address you entered plus the www, root and regional storefront
              addresses. The store may be blocking our scanner right now — trying again often
              works.
            </p>
            <button
              onClick={onReanalyze}
              disabled={reanalyzing}
              className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 font-bold text-[var(--on-accent)] hover:opacity-90 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${reanalyzing ? "animate-spin" : ""}`} />
              {reanalyzing ? "Re-analyzing…" : "Re-analyze — try fetching again"}
            </button>
          </Card>
        </div>
      )}

      {r.measured && (
        <>
      <div className="grid gap-5 md:grid-cols-3">
        <Card className="flex flex-col items-center justify-center">
          <Gauge score={r.overall} size={230} />
          {r.competitors.length > 0 ? (
            <div className="mt-4 text-center text-sm text-[var(--dim)]">
              Ranked <b className="text-[var(--text)]">#{rank}</b> of {ranking.length} in{" "}
              {r.nicheLabel.toLowerCase()}
              <span className="block text-xs">Competitor scores are benchmark estimates</span>
            </div>
          ) : (
            <div className="mt-4 text-center text-sm text-[var(--dim)]">No competitor benchmark for this report</div>
          )}
        </Card>
        <Card title="Summary" className="md:col-span-2">
          <p className="leading-relaxed">{r.summary}</p>
          <div className="mt-4 h-56" aria-hidden="true">
            <ResponsiveContainer>
              <RadarChart data={radar}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="k" tick={{ fill: "var(--dim)", fontSize: 11 }} />
                <Radar dataKey="v" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card title="Category scores">
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {r.categories.map((c) => (
            <details key={c.key} className="group border-b border-[var(--border)] pb-3">
              <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-3">
                <span className="font-semibold">{c.label}</span>
                <ScorePill score={c.score} />
              </summary>
              <div className="mt-2 h-1.5 rounded bg-[var(--surface-alt)]">
                <div className="h-full rounded" style={{ width: `${(c.score ?? 0) * 10}%`, background: scoreHex(c.score ?? 0) }} />
              </div>
              <p className="mt-2 text-sm text-[var(--dim)]">{c.summary}</p>
              <ul className="mt-2 space-y-1">
                {c.evidence.map((e, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <StatusIcon s={e.status} />
                    {e.text}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Strengths">
          {r.strengths.length === 0 && (
            <p className="text-sm text-[var(--dim)]">None assessed — strengths only come from checks that actually passed on a store homepage.</p>
          )}
          <ul className="space-y-3">
            {r.strengths.map((s, i) => (
              <li key={i}>
                <div className="flex gap-2 font-semibold">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#3ddc84]" />
                  {s.title}
                </div>
                <p className="ml-6 text-sm text-[var(--dim)]">{s.why}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Weaknesses">
          {r.weaknesses.length === 0 && (
            <p className="text-sm text-[var(--dim)]">None assessed — weaknesses only come from checks that actually failed on a store homepage.</p>
          )}
          <ul className="space-y-3">
            {r.weaknesses.map((w, i) => (
              <li key={i}>
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      w.severity === "Critical"
                        ? "bg-[#ef6461]/20 text-[#ef6461]"
                        : w.severity === "Important"
                          ? "bg-[#f5b83d]/20 text-[#f5b83d]"
                          : "bg-[var(--surface-alt)] text-[var(--dim)]"
                    }`}
                  >
                    {w.severity}
                  </span>
                  {w.title}
                </div>
                <p className="mt-0.5 text-sm text-[var(--dim)]">{w.cost}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Action plan — fixes in order">
        {r.actions.length === 0 && (
          <p className="text-sm text-[var(--dim)]">No action plan — actions only come from failed checks on a store homepage.</p>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          {(["Quick Win", "Short-Term", "Long-Term"] as const).map((tf) => (
            <div key={tf}>
              <div className="mb-2 font-display font-bold text-[var(--accent)]">{tf}</div>
              <ul className="space-y-2">
                {r.actions.length > 0 && r.actions.filter((a) => a.timeframe === tf).length === 0 && (
                  <li className="text-sm text-[var(--dim)]">Nothing here from the checks that failed.</li>
                )}
                {r.actions
                  .filter((a) => a.timeframe === tf)
                  .map((a, i) => (
                    <li key={i} className="rounded-lg bg-[var(--surface-alt)] p-3">
                      <div className="font-semibold">{a.title}</div>
                      <p className="mt-1 text-sm text-[var(--dim)]">{a.why}</p>
                      <div className="mt-2 font-mono text-[11px] text-[var(--dim)]">
                        Impact {a.impact} · Effort {a.effort}
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Competitor ranking — benchmark estimates">
        <p className="mb-3 text-sm text-[var(--dim)]">
          Competitor scores are benchmark estimates from our curated list, not live scans of those
          stores. Your score is the live scan above.
        </p>
        {r.competitors.length === 0 ? (
          <p className="text-sm text-[var(--dim)]">No competitor benchmark for this report.</p>
        ) : (
          <>
        <div className="h-80" aria-hidden="true">
          <ResponsiveContainer>
            <BarChart data={ranking} layout="vertical" margin={{ left: 8, right: 16 }}>
              <XAxis type="number" domain={[0, 10]} tick={{ fill: "var(--dim)", fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={118} tick={{ fill: "var(--text)", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)" }}
                cursor={{ fill: "var(--surface-alt)" }}
              />
              <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                {ranking.map((x) => (
                  <Cell key={x.name} fill={x.me ? "var(--accent)" : "#3a4652"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 space-y-2">
          {r.competitors.map((c) => (
            <div
              key={c.name}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border)] py-2 text-sm"
            >
              <span className="font-semibold">{c.name}</span>
              <ScorePill score={c.score} />
              <span className="text-[var(--dim)]">Benchmark estimate</span>
              <span className="text-[var(--dim)]">Price {c.price}</span>
              <span className="w-full text-[var(--dim)] sm:w-auto sm:flex-1">{c.strength}</span>
            </div>
          ))}
        </div>
          </>
        )}
      </Card>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Card title="SEO audit">
          <ul className="space-y-1.5">
            {r.audits.seo.map((a, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <StatusIcon s={a.status} />
                <span>
                  {a.label}
                  {a.note && <span className="block text-xs text-[var(--dim)]">{a.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Trust audit">
          <ul className="space-y-1.5">
            {r.audits.trust.map((a, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <StatusIcon s={a.status} />
                <span>
                  {a.label}
                  {a.note && <span className="block text-xs text-[var(--dim)]">{a.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Speed & tech — measured">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-[var(--surface-alt)] p-3">
              <div className="font-display text-lg font-extrabold">{r.audits.speed.responseTime}</div>
              <div className="text-xs text-[var(--dim)]">Server response</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-alt)] p-3">
              <div className="font-display text-lg font-extrabold">{r.audits.speed.htmlSize}</div>
              <div className="text-xs text-[var(--dim)]">HTML size</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-alt)] p-3">
              <div className="font-display text-lg font-extrabold">{r.audits.speed.scriptCount}</div>
              <div className="text-xs text-[var(--dim)]">Scripts</div>
            </div>
          </div>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--dim)]">Traffic</dt>
              <dd>Not measured</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--dim)]">Domain age</dt>
              <dd>Not measured</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--dim)]">Platform</dt>
              <dd>{r.audits.tech.platform}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="shrink-0 text-[var(--dim)]">Payments</dt>
              <dd className="text-right">{r.audits.tech.payments.join(", ") || "None detected"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="shrink-0 text-[var(--dim)]">Apps</dt>
              <dd className="text-right">{r.audits.tech.apps.join(", ") || "None detected"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="shrink-0 text-[var(--dim)]">Pricing position</dt>
              <dd className="text-right">{r.audits.pricing.position}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-[var(--dim)]">{r.audits.pricing.note}</p>
        </Card>
        <Card title="Social audit">
          <ul className="space-y-1.5">
            {r.audits.social.map((s) => (
              <li key={s.platform} className="flex items-center gap-2 text-sm">
                <StatusIcon s={s.found ? "pass" : "fail"} />
                <span className="font-semibold">{s.platform}</span>
                {s.found ? (
                  s.url ? (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate text-[var(--accent)] underline"
                      aria-label={`${s.platform} profile (found on homepage)`}
                    >
                      Found — profile
                    </a>
                  ) : (
                    <span className="text-[var(--dim)]">Found</span>
                  )
                ) : (
                  <span className="text-[var(--dim)]">Not found</span>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-[var(--dim)]">
            Only profile links found on the homepage. Follower counts and activity are not measured.
          </p>
        </Card>
      </div>

      {r.copy.length > 0 && (
        <Card title="Copy rewrites">
          <div className="space-y-4">
            {r.copy.map((c, i) => (
              <div key={i} className="grid gap-3 md:grid-cols-[140px_1fr_1fr]">
                <div className="font-mono text-xs uppercase text-[var(--dim)]">{c.label}</div>
                <div className="rounded-lg bg-[var(--surface-alt)] p-3 text-sm text-[var(--dim)] line-through decoration-[#ef6461]/60">
                  {c.before || "(missing)"}
                </div>
                <div className="rounded-lg border border-[#3ddc84]/40 p-3 text-sm">{c.after}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title="Download this report">
        <p className="mb-3 text-sm text-[var(--dim)]">
          Save the full report as a PDF you can open, print, or share — score, all 10 categories,
          strengths, weaknesses, action plan, competitors and audits included.
        </p>
        <button
          onClick={() => downloadReportFile(r, rank, ranking.length)}
          aria-label="Download report as file"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-5 font-bold text-[var(--on-accent)] hover:opacity-90 sm:w-auto"
        >
          <Download className="h-4 w-4" /> Download report
        </button>
      </Card>

      <Card title="Email this report">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (email.trim()) window.location.href = mailto;
          }}
        >
          <label className="sr-only" htmlFor="report-email">Email address</label>
          <input
            id="report-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="h-11 flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-5 font-bold text-[var(--on-accent)]">
            <Mail className="h-4 w-4" /> Send
          </button>
        </form>
        <p className="mt-2 text-xs text-[var(--dim)]">Opens your email app with the summary pre-written.</p>
      </Card>
        </>
      )}
    </div>
  );
}
