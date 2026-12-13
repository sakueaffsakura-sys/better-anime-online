import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { titleOf, yearOf, type AnimeItem } from "@/lib/api";

export function HeroStrip({ items }: { items: AnimeItem[] }) {
  return (
    <div className="no-scrollbar flex h-[420px] gap-2 overflow-x-auto md:overflow-hidden">
      {items.slice(0, 8).map((it, i) => {
        const title = titleOf(it.titles);
        return (
          <div
            key={it.id}
            className="group relative h-full w-40 shrink-0 overflow-hidden rounded-md bg-card transition-all duration-500 md:w-auto md:flex-1 md:hover:flex-[4]"
          >
            {it.poster_src && (
              <img
                src={it.poster_src}
                alt={title}
                loading={i < 4 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <div className="mb-2 flex flex-wrap gap-2 text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {yearOf(it.published_at) && <span>{yearOf(it.published_at)}</span>}
                {it.status && <span>• {it.status}</span>}
                {it.genres?.slice(0, 3).map((g) => <span key={g}>• {g}</span>)}
              </div>
              <h3 className="line-clamp-2 font-bold text-foreground md:text-lg">{title}</h3>
              <div className="hidden max-h-0 overflow-hidden opacity-0 transition-all duration-500 group-hover:max-h-40 group-hover:opacity-100 md:block">
                {it.synopsis && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{it.synopsis}</p>}
                <Link
                  to="/anime/$id"
                  params={{ id: String(it.id) }}
                  className="mt-3 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-bold text-primary-foreground"
                >
                  <Play className="h-4 w-4" /> ASSISTIR
                </Link>
              </div>
              <Link to="/anime/$id" params={{ id: String(it.id) }} className="absolute inset-0 md:hidden" aria-label={title} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
