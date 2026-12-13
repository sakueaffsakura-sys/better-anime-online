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
  return (
    <div className="mx-auto max-w-[1140px] px-4 xl:px-0 py-8">
      <SectionTitle title="Últimos Lançamentos" />
      {error && <p className="py-10 text-center text-muted-foreground">{error.message}</p>}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {items.map((it, i) => <EpisodeCard key={`${it.id}-${i}`} item={it} />)}
      </div>
    </div>
  );
}
