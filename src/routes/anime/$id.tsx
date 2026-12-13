import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { animeQuery, titleOf, yearOf } from "@/lib/api";
import { ScrollRow } from "@/components/site/Rows";

export const Route = createFileRoute("/anime/$id")({
  head: () => ({
    meta: [
      { title: "Anime - Better Anime" },
      { name: "description", content: "Detalhes do anime no Better Anime." },
      { property: "og:title", content: "Anime - Better Anime" },
      { property: "og:description", content: "Detalhes do anime no Better Anime." },
      { property: "og:type", content: "video.tv_show" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AnimePage,
});

function AnimePage() {
  const { id } = Route.useParams();
  const { data, error } = useQuery(animeQuery(id));
  if (error) return <p className="py-16 text-center text-muted-foreground">{error.message}</p>;
  if (!data) return <div className="mx-auto my-8 h-96 max-w-7xl animate-pulse rounded-md bg-card" />;
  const h = data.hero;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{data.format === "movie" ? "Filme" : "Anime"}</p>
          <h1 className="text-3xl font-black md:text-4xl">{titleOf(h.titles)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{yearOf(h.published_at)} • FULL HD</p>
          <p className="mt-4 text-muted-foreground">{h.synopsis}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {h.genres?.map((g) => <span key={g} className="rounded-full bg-card px-3 py-1 text-xs">{g}</span>)}
          </div>
        </div>
        {h.poster_src && <img src={h.poster_src} alt={titleOf(h.titles)} className="w-full rounded-md" />}
      </div>
      <h2 className="mt-10 mb-4 text-xl font-bold">Episódios</h2>
      <ul className="space-y-2">
        {data.episodes.map((e) => (
          <li key={e.id} className="rounded-md bg-card px-4 py-3 text-sm">
            T{e.season} • Episódio {e.number} {e.title ? `— ${e.title}` : ""}
          </li>
        ))}
      </ul>
      <ScrollRow title="Animes parecidos" items={data.recommendations?.items ?? []} />
    </div>
  );
}
