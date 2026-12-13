import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { titleOf, type AnimeItem } from "@/lib/api";

// Destaques: faixa de capas lado a lado; a capa sob o mouse se abre com duração, gêneros, sinopse e "Assistir".
export function HeroStrip({ items }: { items: AnimeItem[] }) {
  return (
    <section aria-label="Destaques" className="no-scrollbar flex h-[300px] overflow-x-auto md:h-[420px] md:overflow-hidden">
      {items.slice(0, 6).map((it, i) => {
        const title = titleOf(it.titles);
        const image = it.backdrop_src ?? it.poster_src;
        return (
          <article
            key={it.id}
            className="group relative h-full w-44 shrink-0 overflow-hidden transition-all duration-500 md:w-auto md:flex-1 md:hover:flex-[3.2]"
          >
            {image && (
              <img
                src={image}
                alt={title}
                loading={i < 3 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/45 transition-colors duration-500 group-hover:bg-linear-to-r group-hover:from-black/90 group-hover:via-black/60 group-hover:to-transparent" />
            <div className="absolute inset-y-0 left-0 flex w-full max-w-md flex-col justify-center gap-3 p-6 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
              <p className="flex items-center gap-1.5 text-xs">
                <Clock className="h-3.5 w-3.5" /> {it.runtime ? `${it.runtime} min` : "24 min"}
              </p>
              {it.genres && it.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {it.genres.slice(0, 4).map((g) => (
                    <span key={g} className="rounded-full border border-gold/70 px-2 py-0.5 text-[11px] text-white">{g}</span>
                  ))}
                </div>
              )}
              <h3 className="text-2xl font-medium text-white">{title}</h3>
              {it.synopsis && <p className="line-clamp-3 text-sm text-white/85">{it.synopsis}</p>}
              <Link
                to="/anime/$id"
                params={{ id: it.id }}
                className="self-start rounded-full bg-primary px-6 py-2 text-sm font-bold uppercase text-primary-foreground hover:bg-primary/90"
              >
                Assistir
              </Link>
            </div>
            <Link to="/anime/$id" params={{ id: it.id }} className="absolute inset-0 md:hidden" aria-label={title} />
          </article>
        );
      })}
    </section>
  );
}
