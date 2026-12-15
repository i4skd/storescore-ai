import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { ArrowRight, Gauge as GaugeIcon, ListChecks, ShieldCheck, Swords } from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { Scanning } from "./components/Scanning";
import { ReportView } from "./components/ReportView";
import { CompareView } from "./components/CompareView";
import { HistoryView } from "./components/HistoryView";
import type { Report } from "./lib";

const FIELDS = actionFields<typeof Actions>();

type View = "scan" | "report" | "compare" | "history";
type NicheKey = "fashion" | "beauty" | "tech" | "home" | "fitness" | "jewelry" | "pets" | "food" | "general";

const selectCls =
  "mt-1 h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--text)] outline-none focus:ring-2 focus:ring-[var(--accent)]";

export function App() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>("scan");
  const [current, setCurrent] = useState<{ report: Report; historyId: number } | null>(null);

  const [url, setUrl] = useState("");
  const [country, setCountry] = useState("Auto-detect");
  const [niche, setNiche] = useState<NicheKey | "auto">("auto");
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanTarget, setScanTarget] = useState("");

  const options = useQuery({
    queryKey: ["scan-options"],
    queryFn: () => api.getScanOptions({}),
  });

  const scan = useMutation({
    mutationFn: async (args: { url: string; country?: string; niche?: NicheKey }) => {
      const [res] = await Promise.all([
        api.scanStore(args),
        new Promise((ok) => setTimeout(ok, 2500)),
      ]);
      return res;
    },
    onSuccess: (res) => {
      setCurrent({ report: res.report, historyId: res.historyId });
      setView("report");
      queryClient.invalidateQueries({ queryKey: ["history"] });
    },
    onError: (e) => setScanError(e instanceof Error ? e.message : "The scan failed. Try again."),
  });

  const reanalyze = useMutation({
    mutationFn: (target: string) => api.scanStore({ url: target }),
    onSuccess: (res) => {
      setCurrent({ report: res.report, historyId: res.historyId });
      queryClient.invalidateQueries({ queryKey: ["history"] });
    },
    onError: (e) => setScanError(e instanceof Error ? e.message : "Re-analyze failed. Try again."),
  });

  function run(target: string) {
    const t = target.trim();
    if (!t) {
      setScanError("Paste a store address first — for example yourstore.com.");
      return;
    }
    setScanError(null);
    setScanTarget(t);
    scan.mutate({
      url: t,
      country: country === "Auto-detect" ? undefined : country,
      niche: niche === "auto" ? undefined : niche,
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run(url);
  }

  function openReport(report: Report, historyId: number) {
    setCurrent({ report, historyId });
    setView("report");
  }

  const navBtn = (v: View, label: string) => (
    <button
      key={v}
      onClick={() => setView(v)}
      aria-current={view === v ? "page" : undefined}
      className={`rounded-lg px-4 py-2 font-mono text-sm ${
        view === v
          ? "bg-[var(--surface-alt)] font-bold text-[var(--text)]"
          : "text-[var(--dim)] hover:text-[var(--text)]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <header className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-safe backdrop-blur">
        <nav aria-label="StoreScore sections" className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-2">
          {navBtn("scan", "Scan")}
          {navBtn("compare", "Compare")}
          {navBtn("history", "History")}
          <span className="ml-auto hidden items-center gap-2 font-mono text-xs text-[var(--dim)] sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            Server live scan
          </span>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        {view === "scan" && (
          <>
            <section className="py-10 sm:py-16">
              {scan.isPending ? (
                <Scanning target={scanTarget} />
              ) : (
                <div className="max-w-3xl">
                  <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-1 font-mono text-xs text-[var(--dim)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                    Live e-commerce audit, fetched by our server
                  </div>
                  <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
                    How good is your store, <span className="text-[var(--accent)]">really?</span>
                  </h1>
                  <p className="mt-5 max-w-xl text-lg text-[var(--dim)]">
                    Paste any store's address. Our server fetches it live and scores it out of 10
                    across speed, trust, product pages, checkout and more — then tells you exactly
                    what to fix first.
                  </p>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    <label className="text-sm text-[var(--dim)]">
                      Shop's country
                      <select
                        aria-label="Shop's country"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className={selectCls}
                      >
                        <option>Auto-detect</option>
                        {(options.data?.countries ?? []).map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm text-[var(--dim)]">
                      What the shop sells
                      <select
                        aria-label="Shop niche"
                        value={niche}
                        onChange={(e) => setNiche(e.target.value as NicheKey | "auto")}
                        className={selectCls}
                      >
                        <option value="auto">Auto-detect</option>
                        {(options.data?.niches ?? []).map((n) => (
                          <option key={n.key} value={n.key}>
                            {n.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <form className="mt-3 flex flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
                    <label className="sr-only" htmlFor="store-url">Store address</label>
                    <input
                      id="store-url"
                      {...FIELDS.scanStore.url}
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="yourstore.com"
                      autoCapitalize="none"
                      autoCorrect="off"
                      className="h-14 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 font-mono text-base outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                    <button className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-7 font-bold text-[var(--on-accent)] transition hover:opacity-90">
                      Analyze store <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                  {scanError && (
                    <p role="alert" className="mt-3 rounded-lg border border-[#ef6461]/40 bg-[#ef6461]/10 px-4 py-3 text-sm">
                      {scanError}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-[var(--dim)]">
                    Try a sample:
                    {(options.data?.demoStores ?? []).map((d) => (
                      <button
                        key={d.domain}
                        onClick={() => run(d.domain)}
                        className="rounded-full border border-[var(--border)] px-3 py-1.5 font-mono text-xs hover:border-[var(--accent)] hover:text-[var(--text)]"
                      >
                        {d.domain}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
            <section className="grid gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
              {[
                [GaugeIcon, "10 weighted categories", "Speed, design, mobile, product, pricing, trust, SEO, checkout, support, social."],
                [Swords, "Competitor benchmarks", "See where you rank against benchmark estimates for stores in your niche and country — not live scans of them."],
                [ListChecks, "Prioritized fixes", "Quick wins first, sorted by impact and effort."],
                [ShieldCheck, "Honest confidence", "Every report says whether it's a live scan, a limited page, or not measured at all. Traffic and followers are not measured."],
              ].map(([Icon, t, d]) => {
                const I = Icon as typeof GaugeIcon;
                return (
                  <div key={t as string} className="bg-[var(--surface)] p-6">
                    <I className="mb-4 h-5 w-5 text-[var(--accent)]" />
                    <div className="font-display font-bold">{t as string}</div>
                    <p className="mt-1 text-sm text-[var(--dim)]">{d as string}</p>
                  </div>
                );
              })}
            </section>
          </>
        )}

        {view === "report" &&
          (current ? (
            <div className="pt-6">
              {reanalyze.isError && (
                <p role="alert" className="mb-4 rounded-lg border border-[#ef6461]/40 bg-[#ef6461]/10 px-4 py-3 text-sm">
                  {reanalyze.error instanceof Error ? reanalyze.error.message : "Re-analyze failed. Try again."}
                </p>
              )}
              <ReportView
                report={current.report}
                onBack={() => setView("scan")}
                onReanalyze={() => current && reanalyze.mutate(current.report.url)}
                reanalyzing={reanalyze.isPending}
                onCompare={() => setView("compare")}
              />
            </div>
          ) : (
            <p className="py-16 text-center text-[var(--dim)]">
              No report open yet.{" "}
              <button onClick={() => setView("scan")} className="text-[var(--accent)] underline">
                Scan a store
              </button>
            </p>
          ))}

        {view === "compare" && (
          <div className="pt-8">
            <CompareView onOpenReport={openReport} />
          </div>
        )}

        {view === "history" && (
          <div className="pt-8">
            <HistoryView onOpenReport={openReport} />
          </div>
        )}
      </main>
    </div>
  );
}
