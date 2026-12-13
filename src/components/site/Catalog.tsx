import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listQuery, searchQuery, yearOf, type Kind } from "@/lib/api";
import { GridSkeleton, PosterGrid } from "./PosterCard";
import { Pager } from "./Pager";
import { Picker } from "./GenrePicker";

export type CatalogSearch = { page: number; genre?: string; lang?: string; q?: string; year?: string };

const LANGS = [
  { value: "legendado", label: "Legendado" },
  { value: "dublado", label: "Dublado" },
];

function yearOptions() {
  const now = 2026;
  return Array.from({ length: now - 1960 + 1 }, (_, i) => String(now - i)).map((y) => ({ value: y, label: y }));
}
const YEARS = yearOptions();

export function Catalog({
  kind,
  search,
  onSearch,
}: {
  kind: Kind;
  search: CatalogSearch;
  onSearch: (s: CatalogSearch) => void;
}) {
  const term = search.q?.trim() ?? "";
  const list = useQuery({ ...listQuery(kind, search.page, search.genre, search.lang), enabled: !term });
  const found = useQuery(searchQuery(term, search.page));
  const data = term ? found.data : list.data;
  const isLoading = term ? found.isLoading : list.isLoading;
  const error = term ? found.error : list.error;

  const [q, setQ] = useState(search.q ?? "");
  const [genre, setGenre] = useState(search.genre ?? "");
  const [year, setYear] = useState(search.year ?? "");
  const [lang, setLang] = useState(search.lang ?? "");

  const filter = () => {
    const next: CatalogSearch = { page: 1 };
    if (genre) next.genre = genre;
    if (lang) next.lang = lang;
    if (year) next.year = year;
    if (q.trim()) next.q = q.trim();
    onSearch(next);
  };

  // Ano: a API não filtra por ano, então o filtro vale para a página carregada.
  const items = (data?.data ?? []).filter((it) => !search.year || yearOf(it.published_at) === search.year);
  const genres = (list.data?.meta.genres ?? []).map((g) => ({ value: g, label: g }));

  return (
    <div className="mx-auto max-w-[1140px] px-4 pb-10">
      <h1 className="pb-8 pt-2 text-center text-[34px] font-normal">
        Assistir {kind === "filmes" ? "Filmes" : "Animes"} Online
      </h1>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && filter()}
        placeholder="Pesquise por titulo..."
        aria-label="Pesquise por título"
        className="h-[37px] w-full rounded-[4px] bg-[#2b2c36] px-3 text-[15px] text-white outline-hidden placeholder:text-white/50 focus:ring-1 focus:ring-primary"
      />
      <div className="mb-5 mt-3 grid grid-cols-2 gap-2 sm:flex sm:gap-[9px]">
        <div className="sm:w-[153px]"><Picker placeholder="Gêneros" options={genres} value={genre} onChange={setGenre} /></div>
        <div className="sm:w-[153px]"><Picker placeholder="Ano" options={YEARS} value={year} onChange={setYear} /></div>
        <div className="sm:w-[153px]"><Picker placeholder="Idioma" options={LANGS} value={lang} onChange={setLang} /></div>
        <button onClick={filter} className="h-[35px] rounded-[4px] bg-primary text-[15px] text-primary-foreground hover:bg-primary/90 sm:w-[152px]">
          Filtrar
        </button>
      </div>
      {error ? (
        <p className="py-16 text-center text-muted-foreground">{error.message}</p>
      ) : isLoading || !data ? (
        <GridSkeleton />
      ) : (
        <>
          {items.length === 0 && search.year ? (
            <p className="py-16 text-center text-muted-foreground">Nenhum título de {search.year} nesta página. Tente a próxima página.</p>
          ) : (
            <PosterGrid items={items} />
          )}
          <Pager page={search.page} last={data.meta.last_page} onPage={(page) => onSearch({ ...search, page })} />
        </>
      )}
    </div>
  );
}
