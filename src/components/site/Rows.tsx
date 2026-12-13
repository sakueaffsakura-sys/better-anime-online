import { Link } from "@tanstack/react-router";
import { Clock, Play, PlusCircle, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { animeQuery, titleOf, type AnimeItem } from "@/lib/api";
import { AudioBadges, Badge, isFinal } from "./Badges";
import { PosterCard } from "./PosterCard";

// Cartão horizontal de "Últimos Lançamentos". Nesse carrossel o "id" é do EPISÓDIO, então o cartão abre o player.
export function EpisodeCard({ item }: { item: AnimeItem }) {
  const title = titleOf(item.titles);
  const label = `${title}${item.number ? ` - Episódio ${item.number}` : ""}`;
  const image = item.still_src ?? item.backdrop_src ?? item.poster_src;
  return (
    <Link to="/episodio/$episodeId" params={{ episodeId: item.id }} title={label} className="group block min-w-0">
      <div className="relative aspect-[1.38/1] overflow-hidden bg-card">
        {image && (
          <img src={image} alt={label} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/30" />
        <p className="absolute left-2.5 top-2.5 flex items-center gap-1 text-[11px] text-white/90">
          <Clock className="h-3 w-3" /> 24 min
        </p>
        <div className="absolute right-2.5 top-2.5 flex gap-1">
          {isFinal(item.status) && <Badge tone="red">FINAL</Badge>}
          <AudioBadges audio={item.audio} />
          <Badge>FULL HD</Badge>
        </div>
        <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5">
          <h3 className="truncate text-[14px] font-normal text-white">{title}</h3>
          {item.number ? (
            <h4 className="text-[14px] font-bold text-white">
              {item.season && item.season > 1 ? `Temporada ${item.season} • ` : ""}Episódio {String(item.number).padStart(2, "0")}
            </h4>
          ) : null}
        </div>
        <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/90 opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-5 w-5 fill-current text-white" />
        </span>
      </div>
    </Link>
  );
}

export function SectionTitle({ title, more }: { title: string; more?: "/lancamentos" | "/animes" }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-[16px] font-normal text-white">
        <PlusCircle className="h-[18px] w-[18px] fill-[#0f3ad6] text-[#1b1c24]" /> {title}
      </h2>
      {more && (
        <Link to={more} className="inline-flex items-center gap-2.5 rounded-[3px] bg-[#0f3ad6] px-3 py-2 text-[15px] text-white hover:brightness-110">
          <Plus className="h-[18px] w-[18px]" strokeWidth={3} /> Ver mais
        </Link>
      )}
    </div>
  );
}

// Cartão vertical de "Últimos animes": "Episódios » N" no topo e o título sobre a capa.
export function NewAnimeCard({ item }: { item: AnimeItem }) {
  const { data } = useQuery(animeQuery(item.id));
  const title = titleOf(item.titles);
  const count = data?.episodes.length;
  return (
    <Link to="/anime/$id" params={{ id: item.id }} title={title} className="group block min-w-0">
      <div className="relative aspect-[165/280] overflow-hidden bg-card">
        {item.poster_src && <img src={item.poster_src} alt={title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />}
        <div className="absolute inset-0 bg-linear-to-b from-black/60 via-transparent to-black/80" />
        <p className="absolute left-2.5 top-2.5 text-[12px] text-white/85">Episódios » {count ?? "…"}</p>
        <h3 className="absolute inset-x-2.5 bottom-2.5 truncate text-[14px] text-white">{title}</h3>
      </div>
    </Link>
  );
}

export function ScrollRow({ title, sub, items }: { title: string; sub?: string; items: AnimeItem[] }) {
  if (items.length === 0 || !title) return null;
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
