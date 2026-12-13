import { Link } from "@tanstack/react-router";
import { titleOf, type AnimeItem } from "@/lib/api";
import { AudioBadges, Badge, isFinal } from "./Badges";
import { PosterCard } from "./PosterCard";

export function EpisodeCard({ item }: { item: AnimeItem }) {
  const title = titleOf(item.titles);
  return (
    <Link to="/anime/$id" params={{ id: String(item.id) }} className="group flex min-w-0 gap-3 rounded-md bg-card p-2 hover:bg-accent">
      <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded">
        {item.poster_src && <img src={item.poster_src} alt={title} loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-1.5">
        <div className="flex flex-wrap gap-1">
          <Badge>FULL HD</Badge>
          <AudioBadges audio={item.audio} />
          {isFinal(item.status) && <Badge tone="red">FINAL</Badge>}
        </div>
        <h3 className="truncate text-sm font-semibold group-hover:text-primary">{title}</h3>
        {item.number !== undefined && (
          <p className="text-xs text-muted-foreground">
            {item.season && item.season > 1 ? `Temporada ${item.season} • ` : ""}Episódio {item.number}
          </p>
        )}
      </div>
    </Link>
  );
}

export function ScrollRow({ title, sub, items }: { title: string; sub?: string; items: AnimeItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="my-10">
      <h2 className="text-xl font-bold">{title}</h2>
      {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
      <div className="no-scrollbar mt-4 flex gap-4 overflow-x-auto pb-2">
        {items.map((it) => (
          <div key={it.id} className="w-36 shrink-0 md:w-44">
            <PosterCard item={it} />
          </div>
        ))}
      </div>
    </section>
  );
}
