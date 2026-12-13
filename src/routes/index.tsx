import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { homeQuery } from "@/lib/api";
import { HeroStrip } from "@/components/site/HeroStrip";
import { ReleaseCalendar } from "@/components/site/ReleaseCalendar";
import { EpisodeCard, ScrollRow } from "@/components/site/Rows";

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

function Home() {
  const { data, error } = useQuery(homeQuery());
  const latest = data?.carousels.find((c) => c.key === "new-episodes");
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {error && <p className="py-10 text-center text-muted-foreground">{error.message}</p>}
      {data ? <HeroStrip items={data.hero} /> : <div className="h-[420px] animate-pulse rounded-md bg-card" />}
      <ReleaseCalendar />
      {latest && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Últimos Lançamentos</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {latest.items.slice(0, 16).map((it, i) => <EpisodeCard key={`${it.id}-${i}`} item={it} />)}
          </div>
        </section>
      )}
      {data?.carousels.filter((c) => c.key !== "new-episodes").map((c) => (
        <ScrollRow key={c.key} title={c.title} items={c.items} {...(c.sub ? { sub: c.sub } : {})} />
      ))}
    </div>
  );
}
