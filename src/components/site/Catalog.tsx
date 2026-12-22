import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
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

  const heading = kind === "filmes" ? "Filmes" : kind === "todos" ? "Animes e filmes" : "Animes";
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-8 sm:px-6 xl:px-8">
      <h1 className="text-[28px] font-extrabold tracking-tight sm:text-[34px]">{heading}</h1>
      <p className="mt-1 text-[14px] text-[var(--dim)]">Legendados e dublados, com episódios novos toda semana.</p>
      <div className="mt-6 flex flex-wrap gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
        <div className="relative min-w-[220px] flex-[2_1_260px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && filter()}
            placeholder="Pesquise por título..."
            aria-label="Pesquise por título"
            className="h-10 w-full rounded-full bg-[var(--surface-2)] pl-10 pr-4 text-[15px] text-white outline-hidden ring-1 ring-[var(--line)] placeholder:text-white/45 focus:ring-[var(--ba)]"
          />
        </div>
        <div className="min-w-[130px] flex-[1_1_140px]"><Picker placeholder="Gêneros" options={genres} value={genre} onChange={setGenre} /></div>
        <div className="min-w-[110px] flex-[1_1_120px]"><Picker placeholder="Ano" options={YEARS} value={year} onChange={setYear} /></div>
        <div className="min-w-[120px] flex-[1_1_130px]"><Picker placeholder="Idioma" options={LANGS} value={lang} onChange={setLang} searchable={false} /></div>
        <button onClick={filter} className="h-10 flex-[0_0_auto] rounded-full bg-[var(--ba)] px-6 text-[15px] font-semibold text-white transition hover:bg-[var(--ba-hover)]">
          Filtrar
        </button>
      </div>
      <div className="mt-8">
        {error ? (
          <p className="py-16 text-center text-[var(--dim)]">{error.message}</p>
        ) : isLoading || !data ? (
          <GridSkeleton />
        ) : (
          <>
            {items.length === 0 && search.year ? (
              <p className="py-16 text-center text-[var(--dim)]">Nenhum título de {search.year} nesta página. Tente a próxima página.</p>
            ) : (
              <PosterGrid items={items} />
            )}
            <Pager page={search.page} last={data.meta.last_page} onPage={(page) => onSearch({ ...search, page })} />
          </>
        )}
      </div>
    </div>
  );
}
