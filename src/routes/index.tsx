import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { homeQuery } from "@/lib/api";
import { HeroStrip } from "@/components/site/HeroStrip";
import { ReleaseCalendar } from "@/components/site/ReleaseCalendar";
import { EpisodeCard, NewAnimeCard, ScrollRow, SectionTitle } from "@/components/site/Rows";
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

const SPECIAL = new Set(["new-episodes", "new-animes"]);

function Home() {
  const { data, error } = useQuery(homeQuery());
  const latest = data?.carousels.find((c) => c.key === "new-episodes");
  const added = data?.carousels.find((c) => c.key === "new-animes");
  // A API manda 5 destaques; o layout clássico tem 6, então completamos com os mais curtidos.
  const extra = data?.carousels.find((c) => c.key === "most-liked")?.items ?? [];
  const heroIds = new Set(data?.hero.map((h) => h.id));
  const hero = [...(data?.hero ?? []), ...extra.filter((e) => !heroIds.has(e.id))].slice(0, 6);
  return (
    <>
      <AppModal />
      {data ? <HeroStrip items={hero} /> : <div className="h-[300px] animate-pulse bg-card" />}
      <div className="mx-auto max-w-[1140px] px-4">
        {error && <p className="py-10 text-center text-muted-foreground">{error.message}</p>}
        <ReleaseCalendar />
        {latest && (
          <section className="mt-12">
            <SectionTitle title="Últimos Lançamentos" more="/lancamentos" />
            <div className="grid gap-x-[30px] gap-y-[13px] sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {latest.items.slice(0, 12).map((it, i) => <EpisodeCard key={`${it.id}-${i}`} item={it} />)}
            </div>
          </section>
        )}
        {added && (
          <section className="mt-14">
            <SectionTitle title="Últimos animes" more="/animes" />
            <div className="grid grid-cols-2 gap-x-[30px] gap-y-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {added.items.slice(0, 12).map((it) => <NewAnimeCard key={it.id} item={it} />)}
            </div>
          </section>
        )}
        {data?.carousels.filter((c) => !SPECIAL.has(c.key)).map((c) => (
          <ScrollRow key={c.key} title={c.title} items={c.items} {...(c.sub ? { sub: c.sub } : {})} />
        ))}
      </div>
    </>
  );
}
