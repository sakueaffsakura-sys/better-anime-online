import { tmdb } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { Clock, Play, PlusCircle, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { animeQuery, titleOf, type AnimeItem } from "@/lib/api";
import { AudioBadges, Badge, isFinal } from "./Badges";
import { PosterCard } from "./PosterCard";
import { useInView } from "@/hooks/use-in-view";

// Cartão horizontal de "Últimos Lançamentos" (card-horizontal do clássico): 190px de altura, véu 40%
// que escurece no hover, play descendo de cima. O "id" é do EPISÓDIO, então abre o player.
export function EpisodeCard({ item }: { item: AnimeItem }) {
  const title = titleOf(item.titles);
  const label = `${title}${item.number ? ` - Episódio ${item.number}` : ""}`;
  const image = item.still_src ?? item.backdrop_src ?? item.poster_src;
  return (
    <Link to="/episodio/$episodeId" params={{ episodeId: item.id }} title={label} className="group relative block h-[190px] min-w-0 overflow-hidden rounded-[3px]">
      <div className="relative h-full w-full overflow-hidden">
        {image && <img src={tmdb(image, "w500")} alt={label} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-black/40 transition-colors duration-[600ms] group-hover:bg-black/60" />
      </div>
      <p className="absolute left-0 top-0 z-[2] flex items-center gap-1 pl-2.5 pt-2.5 text-[11.2px] font-extralight">
        <Clock className="h-3 w-3" /> 24 min
      </p>
      <div className="absolute right-2 top-2.5 z-[2] flex gap-1">
        {isFinal(item.status) && <Badge tone="red">FINAL</Badge>}
        <AudioBadges audio={item.audio} />
        <Badge>FULL HD</Badge>
      </div>
      <div className="absolute bottom-0 z-[2] w-[90%] pb-2.5 pl-2.5 pr-5">
        <h3 className="truncate text-[14.4px] font-light leading-[17.28px]">{title}</h3>
        {item.number ? (
          <h4 className="truncate text-[14.4px] font-medium leading-[17.28px]">
            {item.season && item.season > 1 ? `Temporada ${item.season} • ` : ""}Episódio {String(item.number).padStart(2, "0")}
          </h4>
        ) : null}
      </div>
      <Play className="absolute left-1/2 top-[-50%] z-[2] h-[26px] w-[26px] -translate-x-1/2 -translate-y-1/2 fill-current transition-[top] duration-[600ms] group-hover:top-1/2" />
    </Link>
  );
}

export function SectionTitle({ title, more }: { title: string; more?: "/lancamentos" | "/animes" }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="flex items-center text-base font-light [text-shadow:0_0_16px_#fff]">
        <PlusCircle className="mr-2.5 h-4 w-4 fill-[var(--ba)] text-[#131219] [text-shadow:none]" /> {title}
      </h2>
      {more && (
        <Link to={more} className="inline-flex items-center gap-2 rounded-[4px] bg-[var(--ba-btn)] px-3 py-1.5 text-base text-white hover:bg-[var(--ba-btn-hover)]">
          <Plus className="h-4 w-4" strokeWidth={3} /> Ver mais
        </Link>
      )}
    </div>
  );
}

// Cartão vertical de "Últimos animes" (new-added do clássico): 165x280, degradê em cima e embaixo.
export function NewAnimeCard({ item }: { item: AnimeItem }) {
  // O catálogo já manda a contagem na maioria dos casos; se faltar, busca só quando o cartão aparece na tela.
  const [ref, visible] = useInView<HTMLAnchorElement>();
  const known = item.episodes_count ?? undefined;
  const { data } = useQuery({ ...animeQuery(item.id), enabled: known === undefined && visible });
  const title = titleOf(item.titles);
  const count = known ?? data?.episodes.length;
  return (
    <Link ref={ref} to="/anime/$id" params={{ id: item.id }} title={title} className="group relative mb-4 block min-w-0">
      <div className="relative h-[280px] overflow-hidden rounded-t-[5px]">
        {item.poster_src && <img src={tmdb(item.poster_src, "w342")} alt={title} loading="lazy" decoding="async" className="h-[280px] w-full object-cover" />}
        <div className="absolute inset-x-0 top-0 h-[30%] bg-linear-to-b from-black/80 to-transparent transition-all duration-[600ms] group-hover:h-[110%]" />
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-linear-to-t from-black/80 to-transparent" />
      </div>
      <p className="absolute left-0 top-0 z-[2] pl-2.5 pt-2.5 text-[12.8px] font-extralight">Episódios » {count ?? "…"}</p>
      <div className="absolute bottom-0 z-[2] w-[90%] pb-2.5 pl-2.5 pr-5">
        <h3 className="truncate text-[14.4px] font-light">{title}</h3>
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
