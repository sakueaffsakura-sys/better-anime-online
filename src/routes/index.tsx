import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { homeQuery, type AnimeItem } from "@/lib/api";
import { useLibrary } from "@/lib/library";
import { HeroBanner } from "@/components/site/HeroStrip";
import { ContinueCard, EpisodeCard, Row, ScrollRow, SectionTitle } from "@/components/site/Rows";
import { CardSkeleton } from "@/components/site/PosterCard";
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

const wrap = "mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8";

function Home() {
  const { data, error } = useQuery(homeQuery());
  const { lib, loggedIn, update } = useLibrary();
  const latest = data?.carousels.find((c) => c.key === "new-episodes");
  const added = data?.carousels.find((c) => c.key === "new-animes");
  const others = (data?.carousels ?? []).filter((c) => c.key !== "new-episodes" && c.key !== "new-animes" && c.items.length > 0);
  // Destaques: os da API e, se vierem poucos, os mais curtidos.
  const extra = data?.carousels.find((c) => c.key === "most-liked")?.items ?? [];
  const heroIds = new Set(data?.hero.map((h) => h.id));
  const hero: AnimeItem[] = [...(data?.hero ?? []), ...extra.filter((e) => !heroIds.has(e.id))].slice(0, 6);
  const continuing = lib.history.filter((h) => !h.hidden && h.duration > 0 && h.position / h.duration < 0.95).slice(0, 20);
  const hide = (path: string) => update((l) => ({ history: l.history.map((h) => (h.ref.path === path ? { ...h, hidden: true } : h)) }));

  return (
    <>
      <AppModal />
      {data ? <HeroBanner items={hero} /> : <div className="-mt-16 h-[78vh] max-h-[680px] min-h-[460px] animate-pulse bg-white/[0.03]" />}
      <div className={`${wrap} relative z-10 -mt-10`}>
        {error && <p className="py-10 text-center text-[var(--dim)]">{error.message}</p>}
        {loggedIn && continuing.length > 0 && (
          <section className="mt-4">
            <SectionTitle title="Continuar assistindo" more="/perfil" moreLabel="Minha lista" />
            <Row width="w-[260px] sm:w-[300px]">
              {continuing.map((h) => <ContinueCard key={h.ref.path} item={h} onRemove={() => hide(h.ref.path)} />)}
            </Row>
          </section>
        )}
        {latest ? (
          <section className="mt-10">
            <SectionTitle title="Últimos lançamentos" more="/lancamentos" />
            <Row width="w-[260px] sm:w-[300px]">
              {latest.items.slice(0, 20).map((it, i) => <EpisodeCard key={`${it.id}-${i}`} item={it} />)}
            </Row>
          </section>
        ) : (
          !error && (
            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
            </div>
          )
        )}
        {added && <ScrollRow title="Últimos animes adicionados" items={added.items.slice(0, 24)} more="/animes" />}
        {others.map((c) => <ScrollRow key={c.key} title={c.title} items={c.items.slice(0, 24)} />)}
        <section className="mt-12">
          <SectionTitle title="Calendário de lançamentos" />
          <ReleaseCalendar />
        </section>
      </div>
    </>
  );
}
