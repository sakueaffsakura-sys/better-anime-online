import { Link } from "@tanstack/react-router";
import { titleOf, type AnimeItem } from "@/lib/api";
import { AudioBadges, Badge } from "./Badges";

export function PosterCard({ item, eager = false }: { item: AnimeItem; eager?: boolean }) {
  const title = titleOf(item.titles);
  return (
    <Link to="/anime/$id" params={{ id: String(item.id) }} className="group block min-w-0">
      <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-card">
        {item.poster_src && (
          <img
            src={item.poster_src}
            alt={title}
            loading={eager ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        <div className="absolute left-1.5 top-1.5 flex gap-1">
          <Badge>FULL HD</Badge>
          <AudioBadges audio={item.audio} />
        </div>
      </div>
      <h3 className="mt-2 line-clamp-2 text-sm font-medium text-foreground group-hover:text-primary">{title}</h3>
      {item.episodes_count !== undefined && (
        <p className="text-xs text-muted-foreground">{item.episodes_count} episódios</p>
      )}
    </Link>
  );
}

export function PosterGrid({ items }: { items: AnimeItem[] }) {
  if (items.length === 0) return <p className="py-16 text-center text-muted-foreground">Nenhum resultado encontrado.</p>;
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((it, i) => (
        <PosterCard key={`${it.id}-${i}`} item={it} eager={i < 6} />
      ))}
    </div>
  );
}

export function GridSkeleton({ n = 12 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="aspect-[2/3] animate-pulse rounded-md bg-card" />
      ))}
    </div>
  );
}
