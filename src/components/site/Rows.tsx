import { Link } from "@tanstack/react-router";
import { Clock, Play, PlusCircle, Plus } from "lucide-react";
import { titleOf, yearOf, type AnimeItem } from "@/lib/api";
import { AudioBadges, Badge, isFinal } from "./Badges";
import { PosterCard } from "./PosterCard";

// Cartão horizontal de "Últimos Lançamentos": abre direto o episódio.
export function EpisodeCard({ item }: { item: AnimeItem }) {
  const title = titleOf(item.titles);
  const label = `${title}${item.number ? ` - Episódio ${item.number}` : ""}`;
  const inner = (
    <>
      <div className="relative aspect-video overflow-hidden rounded-md bg-card">
        {item.poster_src && (
          <img src={item.poster_src} alt={label} loading="lazy" className="h-full w-full object-cover object-[center_25%] transition-transform duration-300 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-black/10" />
        <div className="absolute right-2 top-2 flex gap-1">
          {isFinal(item.status) && <Badge tone="red">FINAL</Badge>}
          <AudioBadges audio={item.audio} />
          <Badge>FULL HD</Badge>
        </div>
        <p className="absolute left-2 top-2 flex items-center gap-1 text-[11px] text-white">
          <Clock className="h-3 w-3" /> 24 min
        </p>
        <div className="absolute inset-x-0 bottom-0 p-3">
          <h3 className="truncate text-sm font-medium text-white">{title}</h3>
          {item.number !== undefined && item.number !== null && (
            <h4 className="text-xs text-white/80">
              {item.season && item.season > 1 ? `Temporada ${item.season} • ` : ""}Episódio {item.number}
            </h4>
          )}
        </div>
        <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/90 opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-5 w-5 fill-current text-white" />
        </span>
      </div>
    </>
  );
  if (item.number)
    return (
      <Link to="/episodio/$animeId/$season/$number" params={{ animeId: item.id, season: String(item.season ?? 1), number: String(item.number) }} title={label} className="group block min-w-0">
        {inner}
      </Link>
    );
  return (
    <Link to="/anime/$id" params={{ id: item.id }} title={label} className="group block min-w-0">
      {inner}
    </Link>
  );
}

export function SectionTitle({ title, more }: { title: string; more?: "/lancamentos" | "/animes" }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-xl font-medium">
        <PlusCircle className="h-5 w-5 text-primary" /> {title}
      </h2>
      {more && (
        <Link to={more} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Ver mais
        </Link>
      )}
    </div>
  );
}

// Cartão vertical de "Últimos animes".
export function NewAnimeCard({ item }: { item: AnimeItem }) {
  const title = titleOf(item.titles);
  return (
    <Link to="/anime/$id" params={{ id: item.id }} title={title} className="group block min-w-0">
      <div className="aspect-[2/3] overflow-hidden rounded-md bg-card">
        {item.poster_src && <img src={item.poster_src} alt={title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        {yearOf(item.published_at) ? `Ano » ${yearOf(item.published_at)}` : item.audio}
      </p>
      <h3 className="line-clamp-2 text-sm font-medium group-hover:text-primary">{title}</h3>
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
