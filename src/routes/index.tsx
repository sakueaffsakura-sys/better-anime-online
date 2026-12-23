import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { homeQuery, type AnimeItem } from "@/lib/api";
import { useLibrary } from "@/lib/library";
import { HeroStrip } from "@/components/site/HeroStrip";
import { ContinueCard, EpisodeCard, SectionTitle } from "@/components/site/Rows";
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

// Início no visual clássico: 6 destaques de ponta a ponta e, abaixo, as seções em grade com "Ver mais".
function Home() {
  const { data, error } = useQuery(homeQuery());
  const { lib, loggedIn, update } = useLibrary();
  const latest = data?.carousels.find((c) => c.key === "new-episodes");
  const added = data?.carousels.find((c) => c.key === "new-animes");
  const others = (data?.carousels ?? []).filter((c) => c.key !== "new-episodes" && c.key !== "new-animes" && c.items.length > 0);
  // A API manda 5 destaques; o layout clássico tem 6, então completamos com os mais curtidos.
  const extra = data?.carousels.find((c) => c.key === "most-liked")?.items ?? [];
  const heroIds = new Set(data?.hero.map((h) => h.id));
  const hero: AnimeItem[] = [...(data?.hero ?? []), ...extra.filter((e) => !heroIds.has(e.id))].slice(0, 6);
  const continuing = lib.history.filter((h) => !h.hidden && h.duration > 0 && h.position / h.duration < 0.95).slice(0, 4);
  const hide = (path: string) => update((l) => ({ history: l.history.map((h) => (h.ref.path === path ? { ...h, hidden: true } : h)) }));

  return (
    <>
      <AppModal />
      {data ? <HeroStrip items={hero} /> : <div className="h-[300px] animate-pulse bg-white/5" />}
      <div className={wrap}>
        {error && <p className="py-10 text-center text-muted-foreground">{error.message}</p>}
        {loggedIn && continuing.length > 0 && (
          <section className="mt-12">
            <SectionTitle title="Continuar assistindo" more="/perfil" moreLabel="Minha lista" />
            <div className={EP_GRID}>
              {continuing.map((h) => <ContinueCard key={h.ref.path} item={h} onRemove={() => hide(h.ref.path)} />)}
            </div>
          </section>
        )}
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
        {others.map((c) => (
          <section key={c.key} className="mt-14">
            <SectionTitle title={c.title} />
            <div className={POSTER_GRID}>
              {c.items.slice(0, 12).map((it, i) => <PosterCard key={`${it.id}-${i}`} item={it} />)}
            </div>
          </section>
        ))}
        <section className="mt-14">
          <h2 className="mb-4 flex items-center gap-2.5 text-[21px] font-bold tracking-tight text-white">
            <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[var(--ba)]" />
            Calendário de lançamentos
          </h2>
          <ReleaseCalendar />
        </section>
      </div>
    </>
  );
}
