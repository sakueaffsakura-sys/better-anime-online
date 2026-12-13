export function Pager({ page, last, onPage }: { page: number; last: number; onPage: (p: number) => void }) {
  if (last <= 1) return null;
  const from = Math.max(1, Math.min(page - 2, last - 4));
  const pages = Array.from({ length: Math.min(5, last) }, (_, i) => from + i);
  const btn = "h-9 min-w-9 rounded-md px-3 text-sm font-medium transition-colors";
  return (
    <nav className="mt-10 flex flex-wrap justify-center gap-2" aria-label="Paginação">
      <button className={`${btn} bg-card hover:bg-accent disabled:opacity-40`} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ‹
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPage(p)}
          aria-current={p === page ? "page" : undefined}
          className={`${btn} ${p === page ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}`}
        >
          {p}
        </button>
      ))}
      <button className={`${btn} bg-card hover:bg-accent disabled:opacity-40`} disabled={page >= last} onClick={() => onPage(page + 1)}>
        ›
      </button>
    </nav>
  );
}
