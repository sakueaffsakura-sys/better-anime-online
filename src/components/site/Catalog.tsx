import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { audioMatches, listQuery, type Kind } from "@/lib/api";
import { GridSkeleton, PosterGrid } from "./PosterCard";
import { Pager } from "./Pager";
import { GenrePicker } from "./GenrePicker";

export type CatalogSearch = { page: number; genre?: string; lang?: string; q?: string };

export function Catalog({
  kind,
  search,
  onSearch,
}: {
  kind: Kind;
  search: CatalogSearch;
  onSearch: (s: CatalogSearch) => void;
}) {
  const { data, isLoading, error } = useQuery(listQuery(kind, search.page, search.genre));
  const [q, setQ] = useState(search.q ?? "");
  const [genre, setGenre] = useState(search.genre ?? "");
  const [lang, setLang] = useState(search.lang ?? "todos");

  const filter = () => {
    const next: CatalogSearch = { page: 1 };
    if (genre) next.genre = genre;
    if (lang !== "todos") next.lang = lang;
    if (q.trim()) next.q = q.trim();
    onSearch(next);
  };

  const needle = (search.q ?? "").toLowerCase();
  const items = (data?.data ?? []).filter(
    (it) =>
      audioMatches(it.audio, search.lang ?? "todos") &&
      (!needle || JSON.stringify(it.titles).toLowerCase().includes(needle)),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">Assistir {kind === "filmes" ? "Filmes" : "Animes"} Online</h1>
      <div className="mb-8 grid gap-3 rounded-md bg-card p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && filter()}
          placeholder="Pesquise por título..."
          className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
        />
        <GenrePicker genres={data?.meta.genres ?? []} value={genre} onChange={setGenre} />
        <select
          aria-label="Idioma"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="todos">Idioma: Todos</option>
          <option value="legendado">Legendado</option>
          <option value="dublado">Dublado</option>
        </select>
        <button onClick={filter} className="h-10 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90">
          Filtrar
        </button>
      </div>
      {error ? (
        <p className="py-16 text-center text-muted-foreground">{error.message}</p>
      ) : isLoading || !data ? (
        <GridSkeleton />
      ) : (
        <>
          <PosterGrid items={items} />
          <Pager page={search.page} last={data.meta.last_page} onPage={(page) => onSearch({ ...search, page })} />
        </>
      )}
    </div>
  );
}
