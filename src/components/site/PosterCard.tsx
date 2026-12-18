import { tmdb } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { titleOf, yearOf, type AnimeItem } from "@/lib/api";
import { Badge } from "./Badges";

// Cartão vertical do clássico: capa 165x280 com degradê em cima, etiqueta de qualidade,
// título em negrito e "Episódios / N" em cinza; no hover o degradê cobre tudo e o texto desce 7px.
export function PosterCard({ item, eager = false }: { item: AnimeItem; eager?: boolean }) {
  const title = titleOf(item.titles);
  const count = item.episodes_count;
  return (
    <Link to="/anime/$id" params={{ id: item.id }} title={title} className="group relative mb-[30px] block min-w-0">
      <div className="relative overflow-hidden rounded-t-[5px]">
        {item.poster_src ? (
          <img src={tmdb(item.poster_src, "w342")} alt={title} loading={eager ? "eager" : "lazy"} decoding="async" className="h-[280px] w-full object-cover" />
        ) : (
          <div className="h-[280px] w-full bg-white/5" />
        )}
        <div className="absolute inset-x-0 top-0 h-[30%] bg-linear-to-b from-black/80 to-transparent transition-all duration-[600ms] group-hover:h-[110%]" />
        <div className="absolute right-2 top-2.5">
          <Badge>FULL HD</Badge>
        </div>
      </div>
      <div className="relative top-0 transition-all duration-[600ms] group-hover:top-[7px]">
        <h3 className="truncate pt-2 text-base font-bold leading-[19.2px]">{title}</h3>
        <p className="flex justify-between pt-[3px] text-[14.4px] text-white/40">
          {count !== undefined && count !== null ? (
            <><span>Episódios</span><span>{count}</span></>
          ) : (
            <><span>Ano</span><span>{yearOf(item.published_at)}</span></>
          )}
        </p>
      </div>
    </Link>
  );
}

export function PosterGrid({ items }: { items: AnimeItem[] }) {
  if (items.length === 0) return <p className="py-16 text-center text-muted-foreground">Nenhum resultado encontrado.</p>;
  return (
    <div className="grid grid-cols-2 gap-x-[30px] sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((it, i) => (
        <PosterCard key={`${it.id}-${i}`} item={it} eager={i < 6} />
      ))}
    </div>
  );
}

export function GridSkeleton({ n = 12 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-[30px] sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="mb-[30px] h-[332px] animate-pulse bg-white/5" />
      ))}
    </div>
  );
}
