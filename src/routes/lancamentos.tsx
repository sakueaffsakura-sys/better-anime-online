import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { homeQuery } from "@/lib/api";
import { EpisodeCard } from "@/components/site/Rows";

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
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8 py-8">
      <h1 className="mb-1 text-[28px] font-extrabold tracking-tight sm:text-[34px]">Últimos lançamentos</h1>
      <p className="mb-6 text-[14px] text-[var(--dim)]">Os episódios mais recentes, legendados e dublados.</p>
      {error && <p className="py-10 text-center text-muted-foreground">{error.message}</p>}
      {!data && !error && <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-video animate-pulse rounded-md bg-white/5" />)}</div>}
      <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {items.map((it, i) => <EpisodeCard key={`${it.id}-${i}`} item={it} />)}
      </div>
    </div>
  );
}
