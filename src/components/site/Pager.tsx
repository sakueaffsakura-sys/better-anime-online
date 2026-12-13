// Paginação como o clássico: bolinhas azuis "‹ 1 2 … 10 … 177 178 ›" com brilho.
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

const pill = "flex h-[33px] min-w-[33px] items-center justify-center rounded-full px-2.5 text-[15px] text-white shadow-[0_0_12px_rgba(15,58,214,0.6)] transition-colors";

export function Pager({ page, last, onPage }: { page: number; last: number; onPage: (p: number) => void }) {
  if (last <= 1) return null;
  return (
    <nav className="mt-12 flex flex-wrap justify-center gap-2" aria-label="Paginação">
      <button className={`${pill} bg-[#0f3ad6] disabled:opacity-50`} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Página anterior">
        ‹
      </button>
      {pagesFor(page, last).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className={`${pill} bg-[#0f3ad6]`}>…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${pill} ${p === page ? "bg-[#0a2378]" : "bg-[#0f3ad6] hover:bg-[#2a55f0]"}`}
          >
            {p}
          </button>
        ),
      )}
      <button className={`${pill} bg-[#0f3ad6] disabled:opacity-50`} disabled={page >= last} onClick={() => onPage(page + 1)} aria-label="Próxima página">
        ›
      </button>
    </nav>
  );
}
