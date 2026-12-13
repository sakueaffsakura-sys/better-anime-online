import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { animeQuery, titleOf, type AnimeItem } from "@/lib/api";

const runtimeText = (min?: number | null) => {
  if (!min) return "24 min";
  return min >= 60 ? `${Math.floor(min / 60)} hr ${min % 60} min` : `${min} min`;
};

// Uma capa dos destaques. Gêneros e duração vêm da página do anime (fica em cache).
function HeroCard({ item, index }: { item: AnimeItem; index: number }) {
  const { data } = useQuery(animeQuery(item.id));
  const hero = data?.hero;
  const title = titleOf(item.titles);
  const image = item.poster_src ?? item.backdrop_src ?? hero?.backdrop_src;
  const genres = item.genres ?? hero?.genres ?? [];
  const synopsis = item.synopsis ?? hero?.synopsis;
  return (
    <article className="group relative h-full w-44 shrink-0 overflow-hidden transition-all duration-500 md:w-auto md:flex-1 md:hover:flex-[3.2]">
      {image && (
        <img
          src={image}
          alt={title}
          loading={index < 3 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
          className="absolute inset-0 h-full w-full object-cover object-[center_20%] group-hover:object-center"
        />
      )}
      <div className="absolute inset-0 bg-transparent transition-colors duration-500 group-hover:bg-transparent group-hover:bg-linear-to-r group-hover:from-[#12131a]/95 group-hover:via-[#12131a]/70 group-hover:to-transparent" />
      <div className="absolute inset-y-0 left-0 flex w-full max-w-[420px] flex-col justify-center gap-3 p-7 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
        <p className="flex items-center gap-1.5 text-xs text-white">
          <Clock className="h-3.5 w-3.5" /> {runtimeText(item.runtime ?? hero?.runtime)}
        </p>
        {genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {genres.slice(0, 4).map((g) => (
              <span key={g} className="rounded-full border border-white/80 px-2.5 py-0.5 text-[11px] text-white">{g}</span>
            ))}
          </div>
        )}
        <h3 className="text-[22px] font-medium leading-tight text-white">{title}</h3>
        {synopsis && <p className="line-clamp-3 text-[13px] text-white/90">{synopsis}</p>}
        <Link
          to="/anime/$id"
          params={{ id: item.id }}
          className="self-start rounded-full bg-primary px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-primary-foreground hover:bg-primary/90"
        >
          Assistir
        </Link>
      </div>
      <Link to="/anime/$id" params={{ id: item.id }} className="absolute inset-0 md:hidden" aria-label={title} />
    </article>
  );
}

// Destaques: 6 capas lado a lado, de ponta a ponta; a capa sob o mouse se abre.
export function HeroStrip({ items }: { items: AnimeItem[] }) {
  return (
    <section aria-label="Destaques" className="no-scrollbar flex h-[300px] overflow-x-auto md:h-[300px] md:overflow-hidden">
      {items.slice(0, 6).map((it, i) => (
        <HeroCard key={it.id} item={it} index={i} />
      ))}
    </section>
  );
}
