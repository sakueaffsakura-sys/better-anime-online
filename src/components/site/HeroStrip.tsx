import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { animeQuery, titleOf, type AnimeItem } from "@/lib/api";

const runtimeText = (min?: number | null) => {
  if (!min) return "24 min";
  return min >= 60 ? `${Math.floor(min / 60)} hr ${min % 60} min` : `${min} min`;
};

// Uma capa dos destaques, como o clássico: 1/6 da largura, 300px de altura, véu escuro;
// no hover cresce para 500px e o painel com gradiente entra pela esquerda.
function HeroCard({ item, index }: { item: AnimeItem; index: number }) {
  const { data } = useQuery(animeQuery(item.id));
  const hero = data?.hero;
  const title = titleOf(item.titles);
  const image = item.poster_src ?? item.backdrop_src ?? hero?.backdrop_src;
  const genres = item.genres ?? hero?.genres ?? [];
  const synopsis = item.synopsis ?? hero?.synopsis;
  return (
    <article className="group relative h-[300px] w-[16.6667%] overflow-hidden max-md:shrink-0 transition-all duration-[600ms] max-md:w-44 md:hover:w-[500px]">
      {image && (
        <img
          src={image}
          alt={title}
          loading={index < 3 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 z-[1] bg-black/40" />
      <div className="absolute top-0 z-[2] h-full w-full bg-[linear-gradient(0deg,rgba(11,11,14,0.9)_0,rgba(11,11,14,0.8)_22%,rgba(7,6,10,0.7)_58%,rgba(7,6,10,0.65)_100%)] transition-[left] duration-[600ms] -left-[1000px] group-hover:left-0" />
      <div className="absolute top-0 z-[3] h-full w-full pl-5 pt-[15px] transition-[left] duration-[600ms] -left-[1000px] group-hover:left-0">
        <p className="flex items-center gap-1 pb-1 text-[11.2px]">
          <Clock className="h-3 w-3" /> {runtimeText(item.runtime ?? hero?.runtime)}
        </p>
        <div className="flex flex-wrap gap-1">
          {genres.slice(0, 4).map((g) => (
            <span key={g} className="inline-block rounded-[25px] border border-white/60 px-[9px] text-[11.2px] font-light text-white/90">{g}</span>
          ))}
        </div>
        <h3 className="w-4/5 truncate py-5 text-[19.2px] font-light">{title}</h3>
        {synopsis && <p className="line-clamp-6 max-w-[70%] text-[12.8px] leading-[19.2px] text-[#e0dede]">{synopsis}</p>}
        <div className="pt-[25px]">
          <Link
            to="/anime/$id"
            params={{ id: item.id }}
            className="inline-block rounded-[25px] bg-[var(--ba)] px-[19px] py-2 text-[12.8px] font-semibold uppercase tracking-[1px] text-white shadow-[0_0_30px_0_var(--ba-glow)] transition-shadow duration-[600ms] hover:shadow-[0_0_38px_0_var(--ba-glow)]"
          >
            Assistir
          </Link>
        </div>
      </div>
      <Link to="/anime/$id" params={{ id: item.id }} className="absolute inset-0 z-[4] md:hidden" aria-label={title} />
    </article>
  );
}

// Destaques: 6 capas de ponta a ponta.
export function HeroStrip({ items }: { items: AnimeItem[] }) {
  return (
    <section aria-label="Destaques" className="no-scrollbar flex overflow-x-auto md:overflow-hidden">
      {items.slice(0, 6).map((it, i) => (
        <HeroCard key={it.id} item={it} index={i} />
      ))}
    </section>
  );
}
