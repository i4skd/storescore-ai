import { scoreHex, scoreLabel } from "../lib";

/** Score gauge. A null score means the homepage couldn't be fetched:
 *  show "Not measured" with an empty arc — never a placeholder number. */
export function Gauge({ score, size = 200 }: { score: number | null; size?: number }) {
  const r = 80;
  const c = Math.PI * r;
  const pct = score == null ? 0 : Math.max(0, Math.min(1, score / 10));
  const color = score == null ? "var(--dim)" : scoreHex(score);
  return (
    <div className="relative" style={{ width: size, height: size * 0.62 }}>
      <svg
        viewBox="0 0 200 120"
        className="h-full w-full"
        role="img"
        aria-label={
          score == null
            ? "Not measured — couldn't fetch this store"
            : `Score ${score.toFixed(1)} out of 10`
        }
      >
        <path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="var(--surface-alt)" strokeWidth="16" strokeLinecap="round" />
        {score != null && (
          <path
            d="M20 105 A80 80 0 0 1 180 105"
            fill="none"
            stroke={color}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={`${c * pct} ${c}`}
            style={{ transition: "stroke-dasharray 1.2s ease" }}
          />
        )}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        {score == null ? (
          <>
            <div className="font-display text-3xl font-extrabold leading-none text-[var(--dim)]">
              Not measured
            </div>
            <div className="mt-1 font-mono text-xs uppercase tracking-widest text-[var(--dim)]">
              Couldn't fetch this store
            </div>
          </>
        ) : (
          <>
            <div className="font-display text-5xl font-extrabold leading-none" style={{ color }}>
              {score.toFixed(1)}
            </div>
            <div className="mt-1 font-mono text-xs uppercase tracking-widest text-[var(--dim)]">
              {scoreLabel(score)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ScorePill({ score }: { score: number | null }) {
  if (score == null) {
    return (
      <span className="inline-block rounded-md bg-[#f5b83d]/15 px-2 py-0.5 font-mono text-xs font-bold text-[#f5b83d]">
        Not measured
      </span>
    );
  }
  return (
    <span
      className="inline-block rounded-md bg-[var(--surface-alt)] px-2 py-0.5 font-mono text-sm font-bold"
      style={{ color: scoreHex(score) }}
    >
      {score.toFixed(1)}
    </span>
  );
}
