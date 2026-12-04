import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

function pageList(page, total) {
  const pages = new Set([1, total, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

export default function Pagination({ page, total, onChange }) {
  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Pagination">
      <button className="btn-ghost" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <FiChevronLeft />
      </button>
      {pageList(page, total).map((p) =>
        typeof p === "string" ? (
          <span key={p} className="px-1 text-ink-faint">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`num h-9 min-w-9 rounded-lg px-2 text-sm font-medium transition-colors ${
              p === page ? "bg-brand text-white" : "text-ink-muted hover:bg-surface-3 hover:text-ink"
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button className="btn-ghost" onClick={() => onChange(page + 1)} disabled={page >= total} aria-label="Next page">
        <FiChevronRight />
      </button>
    </nav>
  );
}
