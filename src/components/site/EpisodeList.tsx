import { Link, useNavigate } from "@tanstack/react-router";
import { EyeOff, Eye, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Episode } from "@/lib/api";
import { animePath, isWatched, setWatched, useLibrary } from "@/lib/library";

type Props = {
  animeId: string;
  episodes: Episode[];
  currentId?: string;
  compact?: boolean;
  movie?: boolean;
};

export const episodeLabel = (e: Episode, movie = false) =>
  movie && e.number === 1 ? e.title || "Filme" : `Episódio ${e.number}${e.title ? ` — ${e.title}` : ""}`;

export function EpisodeList({ animeId, episodes, currentId, compact = false, movie = false }: Props) {
  const { lib, loggedIn, update } = useLibrary();
  const navigate = useNavigate();
  const path = animePath(animeId);
  const seasons = useMemo(() => Array.from(new Set(episodes.map((e) => e.season))).toSorted((a, b) => a - b), [episodes]);
  const currentSeason = episodes.find((e) => e.id === currentId)?.season;
  const [season, setSeason] = useState(currentSeason ?? seasons[0] ?? 1);
  const [q, setQ] = useState("");

  const shown = episodes
    .filter((e) => e.season === season)
    .filter((e) => !q.trim() || `${e.number} ${e.title ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));

  const needLogin = () => {
    toast.info("Entre na sua conta para marcar episódios.");
    void navigate({ to: "/login" });
  };

  const toggle = (e: Episode) => {
    if (!loggedIn) return needLogin();
    const on = !isWatched(lib, path, e.season, e.number);
    update((l) => setWatched(l, path, e.season, [e.number], on));
  };

  const markAll = () => {
    if (!loggedIn) return needLogin();
    update((l) => setWatched(l, path, season, shown.map((e) => e.number), true));
    toast.success("Episódios marcados como vistos.");
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {seasons.length > 1 && (
          <select
            value={season}
            onChange={(ev) => setSeason(Number(ev.target.value))}
            aria-label="Temporada"
            className="h-10 rounded-md border border-input bg-card px-3 text-sm"
          >
            {seasons.map((s) => (
              <option key={s} value={s}>Temporada {s}</option>
            ))}
          </select>
        )}
        {!compact && (
          <button onClick={markAll} className="ml-auto inline-flex items-center gap-2 rounded-[4px] bg-[#f5c518] px-3 py-1.5 text-[13px] text-black hover:brightness-105">
            <EyeOff className="h-4 w-4" /> Marcar todos como Visto
          </button>
        )}
      </div>
      <div className="overflow-hidden rounded-[4px] bg-[#1e1f29]">
        <div className="border-b border-white/5 p-3">
          <input
            value={q}
            onChange={(ev) => setQ(ev.target.value)}
            placeholder="Pesquisar..."
            className="h-[33px] w-full rounded-[4px] bg-[#2b2c36] px-3 text-[13px] text-white outline-hidden placeholder:text-white/50"
          />
        </div>
        <ul className={compact ? "max-h-[520px] overflow-y-auto" : ""}>
          {shown.map((e) => {
            const seen = isWatched(lib, path, e.season, e.number);
            const active = e.id === currentId;
            return (
              <li key={e.id} className={`flex items-center gap-2 border-b border-white/5 px-3 py-2.5 last:border-0 ${active ? "bg-primary/15" : ""}`}>
                <span className={`min-w-0 flex-1 truncate text-[13px] font-medium ${seen ? "text-white/45" : "text-white/90"}`}>
                  {movie ? `Filme - ${e.audio ?? (e.title || "Assistir")}` : episodeLabel(e)}
                </span>
                <button
                  onClick={() => toggle(e)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs text-black ${seen ? "bg-[#f5c518]" : "bg-[#f5c518]/85 hover:bg-[#f5c518]"}`}
                  aria-pressed={seen}
                >
                  {seen ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} Visto
                </button>
                <Link
                  to="/assistir/$animeId/$episodeId"
                  params={{ animeId, episodeId: e.id }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[3px] bg-[#1d2d8f] px-2.5 py-1 text-xs text-white hover:bg-primary"
                >
                  <Play className="h-3 w-3 fill-current" /> Assistir
                </Link>
              </li>
            );
          })}
          {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nenhum episódio.</li>}
        </ul>
      </div>
    </div>
  );
}
