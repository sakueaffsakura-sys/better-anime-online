import { tmdb } from "@/lib/utils";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Eye, EyeOff, Play, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Episode } from "@/lib/api";
import { animePath, isWatched, setWatched, useLibrary } from "@/lib/library";
import { audioShort } from "./PosterCard";

type Props = {
  animeId: string;
  episodes: Episode[];
  currentId?: string;
  movie?: boolean;
  /** Mostra "Marcar temporada como vista" (página do anime). */
  markAll?: boolean;
  /** Lista compacta (página do player). */
  compact?: boolean;
  /** Imagem quando o episódio não tem a sua (capa do anime). */
  fallbackImage?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const PAGE = 48;

export const episodeLabel = (e: Episode, movie = false) => {
  if (movie) return e.audio ? `Filme - ${e.audio}` : e.title || "Filme";
  return `Episódio ${pad(e.number)}`;
};

// Episódios: abas de temporada, busca e cards com imagem; o olho marca como visto (igual ao app).
export function EpisodeList({ animeId, episodes, currentId, movie = false, markAll = false, compact = false, fallbackImage = "" }: Props) {
  const { lib, loggedIn, update } = useLibrary();
  const navigate = useNavigate();
  const path = animePath(animeId);
  const seasons = useMemo(() => Array.from(new Set(episodes.map((e) => e.season))).toSorted((a, b) => a - b), [episodes]);
  const currentSeason = episodes.find((e) => e.id === currentId)?.season;
  const [season, setSeason] = useState(currentSeason ?? seasons[0] ?? 1);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const needle = q.trim().toLowerCase();
  const all = episodes
    .filter((e) => movie || e.season === season) // filme da API vem sem temporada (null)
    .toSorted((a, b) => a.number - b.number)
    .filter((e) => !needle || `${episodeLabel(e, movie)} ${e.number} ${e.title ?? ""}`.toLowerCase().includes(needle));
  // No player, começa perto do episódio atual para ele aparecer sem rolar muito.
  const currentIndex = all.findIndex((e) => e.id === currentId);
  const start = compact && currentIndex >= PAGE ? currentIndex - 5 : 0;
  const shown = all.slice(start, start + limit);
  const seenCount = all.filter((e) => isWatched(lib, path, e.season, e.number)).length;

  const needLogin = () => {
    toast.info("Entre na sua conta para marcar episódios.");
    void navigate({ to: "/login" });
  };
  const toggle = (e: Episode) => {
    if (!loggedIn) return needLogin();
    const on = !isWatched(lib, path, e.season, e.number);
    update((l) => setWatched(l, path, e.season, [e.number], on));
  };
  const markAllSeen = () => {
    if (!loggedIn) return needLogin();
    const on = seenCount < all.length;
    update((l) => setWatched(l, path, season, all.map((e) => e.number), on));
    toast.success(on ? "Episódios marcados como vistos." : "Marcação de vistos tirada.");
  };

  return (
    <div>
      {!movie && (
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          {seasons.length > 1 && (
            <div role="tablist" aria-label="Temporadas" className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto">
              {seasons.map((s) => (
                <button
                  key={s}
                  role="tab"
                  aria-selected={s === season}
                  onClick={() => {
                    setSeason(s);
                    setLimit(PAGE);
                  }}
                  className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-medium transition ${s === season ? "bg-[var(--ba)] text-white" : "bg-[var(--surface-2)] text-white/75 hover:text-white"}`}
                >
                  Temporada {s}
                </button>
              ))}
            </div>
          )}
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
            <input
              value={q}
              onChange={(ev) => setQ(ev.target.value)}
              placeholder="Buscar episódio..."
              aria-label="Buscar episódio"
              className="h-10 w-full rounded-full bg-[var(--surface-2)] pl-10 pr-4 text-[14.5px] text-white outline-hidden ring-1 ring-[var(--line)] placeholder:text-white/45 focus:ring-[var(--ba)]"
            />
          </div>
          {markAll && all.length > 0 && (
            <button onClick={markAllSeen} className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--surface-2)] px-4 text-[14px] font-medium text-white ring-1 ring-[var(--line)] hover:bg-white/10">
              {seenCount < all.length ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {seenCount < all.length ? "Marcar temporada como vista" : "Desmarcar temporada"}
            </button>
          )}
        </div>
      )}

      {shown.length === 0 && <p className="rounded-xl bg-[var(--surface)] px-5 py-8 text-center text-sm text-white/50">Nenhum episódio.</p>}

      <ul className={compact ? "grid max-h-[560px] gap-2 overflow-y-auto pr-1" : "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 lg:grid-cols-3 xl:grid-cols-4"}>
        {shown.map((e) => {
          const seen = isWatched(lib, path, e.season, e.number);
          const active = e.id === currentId;
          const image = e.still_src || fallbackImage;
          const label = episodeLabel(e, movie);
          const name = !movie && e.title && !/^epis[oó]dio\s*\d+$/i.test(e.title.trim()) ? e.title : "";
          const audio = audioShort(e.audio);
          return (
            <li key={e.id} className={compact ? "" : "min-w-0"}>
              <div className={`group relative ${compact ? `flex items-center gap-3 rounded-xl p-2 ${active ? "bg-[var(--ba-soft)] ring-1 ring-[var(--ba)]" : "bg-[var(--surface)] hover:bg-[var(--surface-2)]"}` : ""}`}>
                <Link
                  to="/assistir/$animeId/$episodeId"
                  params={{ animeId, episodeId: e.id }}
                  aria-current={active ? "true" : undefined}
                  className={compact ? "flex min-w-0 flex-1 items-center gap-3" : "block"}
                >
                  <div className={`relative shrink-0 overflow-hidden rounded-lg bg-[var(--surface-2)] ${compact ? "aspect-video w-[124px]" : "aspect-video w-full ring-1 ring-white/5 transition group-hover:ring-2 group-hover:ring-[var(--ba)]"}`}>
                    {image && <img src={tmdb(image, compact ? "w185" : "w500")} alt="" loading="lazy" decoding="async" className={`h-full w-full object-cover transition duration-500 ${seen ? "opacity-45" : ""} ${compact ? "" : "group-hover:scale-[1.04]"}`} />}
                    {!movie && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold">E{pad(e.number)}</span>}
                    {seen && (
                      <span className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500" title="Visto"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
                    )}
                    {!compact && (
                      <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--ba)] opacity-0 shadow-[0_0_28px_var(--ba-glow)] transition group-hover:opacity-100">
                        <Play className="ml-0.5 h-5 w-5 fill-white" />
                      </span>
                    )}
                  </div>
                  <div className={compact ? "min-w-0" : "mt-2 min-w-0 pr-10"}>
                    <p className={`truncate text-[14px] font-medium ${active ? "text-[var(--ba-text)]" : "text-white"}`}>{label}</p>
                    <p className="truncate text-[12.5px] text-[var(--dim)]">{[name, audio].filter(Boolean).join(" • ") || (active ? "Assistindo agora" : "")}</p>
                  </div>
                </Link>
                <button
                  onClick={() => toggle(e)}
                  aria-pressed={seen}
                  aria-label={seen ? `Desmarcar ${label} como visto` : `Marcar ${label} como visto`}
                  title={seen ? "Visto" : "Marcar como visto"}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${seen ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-white/70 hover:bg-white/15 hover:text-white"} ${compact ? "" : "absolute bottom-0 right-0"}`}
                >
                  {seen ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {all.length > start + limit && (
        <div className="mt-6 flex justify-center">
          <button onClick={() => setLimit((l) => l + PAGE)} className="rounded-full bg-[var(--surface-2)] px-6 py-2.5 text-[14.5px] font-medium ring-1 ring-[var(--line)] hover:bg-white/10">
            Mostrar mais ({all.length - start - limit})
          </button>
        </div>
      )}
    </div>
  );
}
