import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

const STEPS = [
  "Fetching the homepage",
  "Detecting platform & apps",
  "Checking speed and mobile setup",
  "Reading trust signals & policies",
  "Auditing SEO tags",
  "Benchmarking against competitors",
  "Writing your action plan",
];

export function Scanning({ target }: { target: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(STEPS.length - 1, x + 1)), 900);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mx-auto w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[var(--dim)]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
        Scanning live
      </div>
      <div className="mb-5 truncate font-display text-xl font-bold">{target}</div>
      <ul className="space-y-2.5">
        {STEPS.map((s, n) => (
          <li key={s} className={`flex items-center gap-3 text-sm ${n > i ? "text-[var(--dim)] opacity-50" : ""}`}>
            {n < i ? (
              <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            ) : n === i ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
            ) : (
              <span className="h-4 w-4 shrink-0" />
            )}
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}
