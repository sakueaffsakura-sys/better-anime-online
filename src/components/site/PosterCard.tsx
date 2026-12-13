import { Link } from "@tanstack/react-router";
import { titleOf, yearOf, type AnimeItem } from "@/lib/api";
import { Badge } from "./Badges";

export function PosterCard({ item, eager = false }: { item: AnimeItem; eager?: boolean }) {
  const title = titleOf(item.titles);
  const count = item.episodes_count;
  return (
    <Link to="/anime/$id" params={{ id: item.id }} title={title} className="group block min-w-0">
      <div className="relative aspect-[164/277] overflow-hidden border border-white/80 bg-card">
        {item.poster_src && (
          <img
            src={item.poster_src}
            alt={title}
            loading={eager ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        <div className="absolute right-1.5 top-1.5">
          <Badge>FULL HD</Badge>
        </div>
      </div>
      <h3 className="mt-2 truncate text-base font-bold text-white group-hover:text-primary">{title}</h3>
      <p className="flex justify-between text-sm text-white/50">
        {count !== undefined && count !== null ? (
          <><span>Episódios</span><span>{count}</span></>
        ) : (
          <><span>Ano</span><span>{yearOf(item.published_at)}</span></>
        )}
      </p>
    </Link>
  );
}

export function PosterGrid({ items }: { items: AnimeItem[] }) {
  if (items.length === 0) return <p className="py-16 text-center text-muted-foreground">Nenhum resultado encontrado.</p>;
  return (
    <div className="grid grid-cols-2 gap-x-[30px] gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((it, i) => (
        <PosterCard key={`${it.id}-${i}`} item={it} eager={i < 6} />
      ))}
    </div>
  );
}

export function GridSkeleton({ n = 12 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-[30px] gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="aspect-[164/277] animate-pulse bg-card" />
      ))}
    </div>
  );
}
