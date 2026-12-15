import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import {
ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, Legend,
} from "recharts";
import { Loader2, Trophy } from "lucide-react";
import { api } from "../api";
import { Gauge, ScorePill } from "./score";
import { Scanning } from "./Scanning";
import { CATEGORY_SHORT, type Report } from "../lib";

type Pair = [{ report: Report; historyId: number }, { report: Report; historyId: number }];

export function CompareView({ onOpenReport }: { onOpenReport: (report: Report, historyId: number) => void }) {
  const [a, setA] = useState("nordwear-studio.com");
  const [b, setB] = useState("voltgear.shop");
  const [error, setError] = useState<string | null>(null);

  const compare = useMutation({
    mutationFn: async (pair: [string, string]): Promise<Pair> => {
      const [ra, rb] = await Promise.all([
        api.scanStore({ url: pair[0] }),
        api.scanStore({ url: pair[1] }),
      ]);
      return [ra, rb] as Pair;
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Comparison failed. Try again."),
  });

  function go(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!a.trim() || !b.trim()) {
      setError("Enter both store addresses to compare.");
      return;
    }
    compare.mutate([a.trim(), b.trim()]);
  }

  const res = compare.data;
  const inp =
    "h-12 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-base outline-none focus:ring-2 focus:ring-[var(--accent)]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Compare two stores</h1>
        <p className="mt-2 text-[var(--dim)]">
          Both stores are scanned live, then put side by side across the same 10 categories.
        </p>
      </div>
      <form onSubmit={go} className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="sr-only" htmlFor="compare-a">First store</label>
        <input id="compare-a" className={inp} value={a} onChange={(e) => setA(e.target.value)} placeholder="firststore.com" />
        <span className="self-center font-mono text-[var(--dim)]">vs</span>
        <label className="sr-only" htmlFor="compare-b">Second store</label>
        <input id="compare-b" className={inp} value={b} onChange={(e) => setB(e.target.value)} placeholder="secondstore.com" />
        <button
          disabled={compare.isPending}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 font-bold text-[var(--on-accent)] disabled:opacity-60"
        >
          {compare.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Compare
        </button>
      </form>
      {error && (
        <p role="alert" className="rounded-lg border border-[#ef6461]/40 bg-[#ef6461]/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}
      {compare.isPending && <Scanning target={`${a} vs ${b}`} />}
      {res && !compare.isPending && (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            {res.map(({ report, historyId }) => (
              <button
                key={historyId}
                onClick={() => onOpenReport(report, historyId)}
                className="flex flex-col items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-left hover:border-[var(--accent)]"
              >
                <span className="mb-3 font-display text-xl font-bold">{report.storeName}</span>
                <Gauge score={report.overall} />
                <span className="mt-3 font-mono text-xs text-[var(--dim)]">
                  {report.domain} · Confidence: {report.confidence} · Open full report
                </span>
                {!report.measured && (
                  <span className="mt-2 text-sm text-[#ef6461]">
                    Not measured — couldn't fetch this store. Open the report to re-analyze.
                  </span>
                )}
                {report.warnings.some((w) => w.includes("doesn't look like an online store")) && (
                  <span className="mt-2 text-sm text-[#ef6461]">
                    This doesn't look like an online store — scores may not apply.
                  </span>
                )}
              </button>
            ))}
          </div>
          {res.some(({ report }) => !report.measured) ? (
            <div
              role="alert"
              className="rounded-xl border border-[#ef6461]/40 bg-[#ef6461]/10 p-5 text-sm"
            >
              <b>Not measured — couldn't fetch {res.filter(({ report }) => !report.measured).map(({ report }) => report.domain).join(" and ")}.</b>{" "}
              No category comparison is shown, because an unfetched store has no score to compare.
              Open its report above and press Re-analyze to try the live fetch again.
            </div>
          ) : (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="h-72" aria-hidden="true">
              <ResponsiveContainer>
                <RadarChart
                  data={res[0].report.categories.map((c, i) => ({
                    k: CATEGORY_SHORT[c.key],
                    a: c.score ?? 0,
                    b: res[1].report.categories[i]?.score ?? 0,
                  }))}
                >
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="k" tick={{ fill: "var(--dim)", fontSize: 11 }} />
                  <Radar name={res[0].report.storeName} dataKey="a" stroke="#3ddc84" fill="#3ddc84" fillOpacity={0.25} />
                  <Radar name={res[1].report.storeName} dataKey="b" stroke="#f5b83d" fill="#f5b83d" fillOpacity={0.25} />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4">
              {res[0].report.categories.map((c, i) => {
                const aScore = c.score ?? 0;
                const o = res[1].report.categories[i]?.score ?? 0;
                return (
                  <div
                    key={c.key}
                    className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-[var(--border)] py-2 text-sm"
                  >
                    <span className="flex items-center justify-end gap-2">
                      {aScore > o && <Trophy className="h-4 w-4 text-[#f5b83d]" aria-label="Winner" />}
                      <ScorePill score={c.score} />
                    </span>
                    <span className="px-1 text-center text-[var(--dim)]">{c.label}</span>
                    <span className="flex items-center gap-2">
                      <ScorePill score={o} />
                      {o > aScore && <Trophy className="h-4 w-4 text-[#f5b83d]" aria-label="Winner" />}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          )}
        </>
      )}
    </div>
  );
}
