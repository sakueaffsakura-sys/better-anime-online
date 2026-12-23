import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { homeQuery } from "@/lib/api";
import { EpisodeCard, SectionTitle } from "@/components/site/Rows";

export const Route = createFileRoute("/lancamentos")({
  head: () => ({
    meta: [
      { title: "Últimos Lançamentos - Better Anime" },
      { name: "description", content: "Os episódios mais recentes, legendados e dublados." },
      { property: "og:title", content: "Últimos Lançamentos - Better Anime" },
      { property: "og:description", content: "Os episódios mais recentes, legendados e dublados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Releases,
});

function Releases() {
  const { data, error } = useQuery(homeQuery());
  const items = data?.carousels.find((c) => c.key === "new-episodes")?.items ?? [];
  const grid = "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-[30px] md:grid-cols-3 lg:grid-cols-4";
  return (
    <div className="mx-auto max-w-[1140px] px-4 py-8 xl:px-0">
      <SectionTitle title="Últimos Lançamentos" />
      {error && <p className="py-10 text-center text-muted-foreground">{error.message}</p>}
      {!data && !error && <div className={grid}>{Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-video animate-pulse rounded-md bg-white/5" />)}</div>}
      {data && items.length === 0 && <p className="py-10 text-center text-muted-foreground">Nenhum lançamento por enquanto.</p>}
      <div className={grid}>
        {items.map((it, i) => <EpisodeCard key={`${it.id}-${i}`} item={it} />)}
      </div>
    </div>
  );
}
