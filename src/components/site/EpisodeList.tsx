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
};

export const episodeLabel = (e: Episode, movie = false) =>
  movie && e.number === 1 ? e.title || "Filme" : `Episódio ${e.number}${e.title ? ` — ${e.title}` : ""}`;

export function EpisodeList({ animeId, episodes, currentId, compact = false }: Props) {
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
          <button onClick={markAll} className="ml-auto inline-flex items-center gap-2 rounded-md bg-gold px-3 py-2 text-sm font-semibold text-gold-foreground">
            <EyeOff className="h-4 w-4" /> Marcar todos como Visto
          </button>
        )}
      </div>
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <div className="border-b border-border p-3">
          <input
            value={q}
            onChange={(ev) => setQ(ev.target.value)}
            placeholder="Pesquisar..."
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
          />
        </div>
        <ul className={compact ? "max-h-[520px] overflow-y-auto" : ""}>
          {shown.map((e) => {
            const seen = isWatched(lib, path, e.season, e.number);
            const active = e.id === currentId;
            return (
              <li key={e.id} className={`flex items-center gap-3 border-b border-border px-3 py-2.5 last:border-0 ${active ? "bg-primary/15" : ""}`}>
                <span className={`min-w-0 flex-1 truncate text-sm ${seen ? "text-muted-foreground" : ""}`}>
                  {episodeLabel(e)}
                </span>
                <button
                  onClick={() => toggle(e)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold ${seen ? "bg-gold text-gold-foreground" : "border border-gold text-gold"}`}
                  aria-pressed={seen}
                >
                  {seen ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} Visto
                </button>
                <Link
                  to="/assistir/$animeId/$episodeId"
                  params={{ animeId, episodeId: e.id }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground"
                >
                  <Play className="h-3.5 w-3.5" /> Assistir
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
