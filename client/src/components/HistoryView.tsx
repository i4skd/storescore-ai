import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Loader2 } from "lucide-react";
import { api } from "../api";
import { ScorePill } from "./score";
import type { Report } from "../lib";

export function HistoryView({ onOpenReport }: { onOpenReport: (report: Report, historyId: number) => void }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const history = useQuery({
    queryKey: ["history"],
    queryFn: () => api.listHistory({ limit: 100 }),
  });

  const open = useMutation({
    mutationFn: (historyId: number) => api.getReport({ historyId }),
    onSuccess: (data, historyId) => onOpenReport(data.report, historyId),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not open that report."),
  });

  const clear = useMutation({
    mutationFn: () => api.clearHistory({}),
    onSuccess: () => {
      setConfirmClear(false);
      queryClient.invalidateQueries({ queryKey: ["history"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not clear history."),
  });

  const items = history.data?.entries ?? [];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">History</h1>
          <p className="mt-1 text-sm text-[var(--dim)]">Every scan is saved here — reopen any report any time.</p>
        </div>
        {items.length > 0 &&
          (confirmClear ? (
            <span className="flex items-center gap-2">
              <button
                onClick={() => clear.mutate()}
                disabled={clear.isPending}
                className="rounded-md bg-[#ef6461] px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
              >
                {clear.isPending ? "Clearing…" : "Yes, delete all"}
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="rounded-md border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
              >
                Keep them
              </button>
            </span>
          ) : (
            <button
              onClick={() => setConfirmClear(true)}
              className="rounded-md border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
            >
              Clear all
            </button>
          ))}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-[#ef6461]/40 bg-[#ef6461]/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}

      {history.isPending ? (
        <div className="flex items-center gap-2 py-16 text-[var(--dim)]">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading your scans…
        </div>
      ) : history.isError ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-12 text-center text-[var(--dim)]">
          History couldn't load.{" "}
          <button onClick={() => history.refetch()} className="text-[var(--accent)] underline">
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-12 text-center text-[var(--dim)]">
          No analyses yet. Run your first live scan and it will be saved here.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {items.map((h) => (
            <li key={h.historyId}>
              <button
                onClick={() => open.mutate(h.historyId)}
                disabled={open.isPending}
                className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-[var(--surface-alt)] disabled:opacity-60"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{h.storeName}</span>
                  <span className="block truncate font-mono text-xs text-[var(--dim)]">
                    {h.domain} · {h.nicheLabel} · {new Date(h.createdAt).toLocaleString()} ·{" "}
                    {h.overall == null || h.confidence === "Not measured" ? (
                      <span className="text-[#ef6461]">Not measured — couldn't fetch</span>
                    ) : h.confidence === "Estimated" ? (
                      <span className="text-[#f5b83d]">Estimated</span>
                    ) : (
                      <span className="text-[#3ddc84]">Live · {h.confidence}</span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <ScorePill score={h.overall} />
                  <ChevronRight className="h-4 w-4 text-[var(--dim)]" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
