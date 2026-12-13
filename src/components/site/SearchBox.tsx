import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { searchQuery, titleOf, yearOf } from "@/lib/api";

// Campo "Buscar..." do cabeçalho, com sugestões (pôster + título) enquanto digita.
export function SearchBox({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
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
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        placeholder="Buscar..."
        aria-label="Buscar anime"
        autoComplete="off"
        className="h-10 w-full rounded-full border border-input bg-card pl-4 pr-10 text-sm outline-hidden focus:border-primary"
      />
      <button aria-label="Buscar" className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground">
        <Search className="h-4 w-4" />
      </button>
      {open && term.length >= 2 && (
        <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-md border border-border bg-popover shadow-xl md:w-96">
          {results.map((r) => (
            <Link
              key={r.id}
              to="/anime/$id"
              params={{ id: r.id }}
              onClick={finish}
              className="flex items-center gap-3 border-b border-border p-2 last:border-0 hover:bg-accent"
            >
              {r.poster_src && <img src={r.poster_src} alt="" loading="lazy" className="h-16 w-11 shrink-0 rounded object-cover" />}
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm font-medium">{titleOf(r.titles)}</span>
                <span className="text-xs text-muted-foreground">{yearOf(r.published_at)} {r.audio ? `• ${r.audio}` : ""}</span>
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
