import { tmdb } from "@/lib/utils";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { searchQuery, titleOf, yearOf } from "@/lib/api";

// Campo "Buscar..." do cabeçalho, com sugestões (pôster + título) enquanto digita.
export function SearchBox({ autoFocus = false, onDone, header = false }: { autoFocus?: boolean; onDone?: () => void; header?: boolean }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, isFetching } = useQuery({ ...searchQuery(term, 1), enabled: term.length >= 2 });
  const results = (data?.data ?? []).slice(0, 6);

  const finish = () => {
    setOpen(false);
    setQ("");
    onDone?.();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    const value = q.trim();
    finish();
    void navigate({ to: "/busca", search: { q: value } });
  };

  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <input
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        // Espera o clique na sugestão terminar antes de fechar a lista.
        onBlur={(e) => {
          const empty = !e.currentTarget.value.trim();
          setTimeout(() => {
            setOpen(false);
            if (header && empty) onDone?.();
          }, 200);
        }}
        placeholder="Buscar anime ou filme..."
        aria-label="Buscar anime"
        autoComplete="off"
        className={header
          ? "h-10 w-full rounded-full bg-white/10 pl-4 pr-11 text-[15px] text-white outline-hidden ring-1 ring-white/15 placeholder:text-white/50 focus:ring-[var(--ba)]"
          : "h-10 w-full rounded-full border border-input bg-card pl-4 pr-10 text-sm outline-hidden focus:border-primary"}
      />
      <button aria-label="Buscar" className={header ? "absolute right-[3px] top-[2px] flex h-[35px] w-[35px] items-center justify-center text-white" : "absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"}>
        <Search className={header ? "h-[19px] w-[19px]" : "h-4 w-4"} strokeWidth={header ? 3.2 : 2} />
      </button>
      {open && term.length >= 2 && (
        <div className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface-2)] shadow-2xl">
          {results.map((r) => (
            <Link
              key={r.id}
              to="/anime/$id"
              params={{ id: r.id }}
              onClick={finish}
              className="flex items-center gap-3 border-b border-[var(--line)] p-2 last:border-0 hover:bg-white/5"
            >
              {r.poster_src && <img src={tmdb(r.poster_src, "w185")} alt="" loading="lazy" decoding="async" className="h-16 w-11 shrink-0 rounded object-cover" />}
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm font-medium">{titleOf(r.titles)}</span>
                <span className="text-xs text-[var(--dim)]">{yearOf(r.published_at)} {r.audio ? `• ${r.audio}` : ""}</span>
              </span>
            </Link>
          ))}
          {!isFetching && results.length === 0 && (
            <p className="p-3 text-sm text-muted-foreground">Não encontrei nada com esse nome...</p>
          )}
          {isFetching && results.length === 0 && <p className="p-3 text-sm text-muted-foreground">Buscando...</p>}
        </div>
      )}
    </form>
  );
}
