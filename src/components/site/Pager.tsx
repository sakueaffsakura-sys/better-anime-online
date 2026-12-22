// Paginação: "‹ 1 2 … 10 … 177 178 ›" em botões redondos; a página atual em destaque.
function pagesFor(page: number, last: number): (number | "…")[] {
  if (last <= 12) return Array.from({ length: last }, (_, i) => i + 1);
  const start = Math.max(1, Math.min(page - 4, last - 11));
  const end = Math.min(last - 2, start + 9);
  const out: (number | "…")[] = [];
  for (let p = start; p <= end; p++) out.push(p);
  if (end < last - 2) out.push("…");
  out.push(last - 1, last);
  if (start > 1) out.unshift(1, "…");
  return out;
}

const pill =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-[14.5px] text-white transition-colors disabled:opacity-40";

export function Pager({ page, last, onPage }: { page: number; last: number; onPage: (p: number) => void }) {
  if (last <= 1) return null;
  return (
    <nav className="mb-6 mt-10 flex flex-wrap justify-center gap-y-2" aria-label="Paginação">
      <button className={`${pill} mr-1.5 bg-[var(--surface-2)] hover:bg-white/10`} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Página anterior">
        ‹
      </button>
      {pagesFor(page, last).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className={`${pill} mr-1.5 text-white/50`}>…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${pill} mr-1.5 ${p === page ? "bg-[var(--ba)] font-semibold shadow-[0_0_20px_var(--ba-page-glow)]" : "bg-[var(--surface-2)] hover:bg-white/10"}`}
          >
            {p}
          </button>
        ),
      )}
      <button className={`${pill} bg-[var(--surface-2)] hover:bg-white/10`} disabled={page >= last} onClick={() => onPage(page + 1)} aria-label="Próxima página">
        ›
      </button>
    </nav>
  );
}
