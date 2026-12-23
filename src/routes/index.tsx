import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { homeQuery, type AnimeItem } from "@/lib/api";
import { HeroStrip } from "@/components/site/HeroStrip";
import { EpisodeCard, SectionTitle } from "@/components/site/Rows";
import { PosterCard } from "@/components/site/PosterCard";
import { ReleaseCalendar } from "@/components/site/ReleaseCalendar";
import { AppModal } from "@/components/site/AppModal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Better Anime - Assistir Animes Online" },
      { name: "description", content: "Assista animes e filmes online, legendados e dublados." },
      { property: "og:title", content: "Better Anime" },
      { property: "og:description", content: "Assista animes e filmes online, legendados e dublados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const wrap = "mx-auto max-w-[1140px] px-4 xl:px-0";
// No celular 2 cards por linha (1 só deixava a página enorme).
const EP_GRID = "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-[30px] md:grid-cols-3 lg:grid-cols-4";
const POSTER_GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-[30px] md:grid-cols-4 xl:grid-cols-6";

// Início no visual clássico: os destaques (slide), o calendário logo abaixo (onde ele ficava antes),
// Últimos Lançamentos e Últimos animes. Só isso.
function Home() {
  const { data, error } = useQuery(homeQuery());
  const latest = data?.carousels.find((c) => c.key === "new-episodes");
  const added = data?.carousels.find((c) => c.key === "new-animes");
  // A API manda 5 destaques; o layout clássico tem 6, então completamos com os mais curtidos.
  const extra = data?.carousels.find((c) => c.key === "most-liked")?.items ?? [];
  const heroIds = new Set(data?.hero.map((h) => h.id));
  const hero: AnimeItem[] = [...(data?.hero ?? []), ...extra.filter((e) => !heroIds.has(e.id))].slice(0, 6);

  return (
    <>
      <AppModal />
      {data ? <HeroStrip items={hero} /> : <div className="h-[300px] animate-pulse bg-white/5" />}
      <div className={wrap}>
        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-2.5 text-[21px] font-bold tracking-tight text-white">
            <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[var(--ba)]" />
            Calendário de lançamentos
          </h2>
          <ReleaseCalendar />
        </section>
        {error && <p className="py-10 text-center text-muted-foreground">{error.message}</p>}
        {latest ? (
          <section className="mt-12">
            <SectionTitle title="Últimos Lançamentos" more="/lancamentos" />
            <div className={EP_GRID}>
              {latest.items.slice(0, 12).map((it, i) => <EpisodeCard key={`${it.id}-${i}`} item={it} />)}
            </div>
          </section>
        ) : (
          !error && (
            <div className={`mt-12 ${EP_GRID}`}>
              {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-video animate-pulse rounded-md bg-white/5" />)}
            </div>
          )
        )}
        {added && added.items.length > 0 && (
          <section className="mt-14">
            <SectionTitle title="Últimos animes" more="/animes" />
            <div className={POSTER_GRID}>
              {added.items.slice(0, 12).map((it, i) => <PosterCard key={`${it.id}-${i}`} item={it} eager={i < 6} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
