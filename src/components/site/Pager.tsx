// Paginação do clássico: bolinhas "‹ 1 2 … 10 … 177 178 ›" azuis com brilho, a atual mais escura.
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
  "inline-block rounded-[29px] px-[14px] py-[9px] text-[14.4px] leading-[18px] text-white shadow-[0_0_20px_0_var(--ba-page-glow)] transition-colors duration-[600ms] ease-in-out";

export function Pager({ page, last, onPage }: { page: number; last: number; onPage: (p: number) => void }) {
  if (last <= 1) return null;
  return (
    <nav className="mb-12 mt-4 flex flex-wrap justify-center gap-y-2" aria-label="Paginação">
      <button className={`${pill} mr-1.5 bg-[var(--ba-bar)] disabled:opacity-100`} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Página anterior">
        ‹
      </button>
      {pagesFor(page, last).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className={`${pill} mr-1.5 bg-[var(--ba-bar)]`}>...</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${pill} mr-1.5 ${p === page ? "bg-[var(--ba-dark)]" : "bg-[var(--ba-bar)] hover:bg-[var(--ba-hover)]"}`}
          >
            {p}
          </button>
        ),
      )}
      <button className={`${pill} bg-[var(--ba-bar)]`} disabled={page >= last} onClick={() => onPage(page + 1)} aria-label="Próxima página">
        ›
      </button>
    </nav>
  );
}
