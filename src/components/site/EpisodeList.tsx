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
  movie?: boolean;
  /** Mostra o botão amarelo "Marcar todos como Visto" acima da lista (página do anime). */
  markAll?: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");

export const episodeLabel = (e: Episode, movie = false) => {
  if (movie) return e.audio ? `Filme - ${e.audio}` : e.title || "Filme";
  return `Episódio ${pad(e.number)}`;
};

// Lista de episódios como o clássico: painel com "Pesquisar...", linhas "Episódio 01" e botões Visto/Assistir.
export function EpisodeList({ animeId, episodes, currentId, movie = false, markAll = false }: Props) {
  const { lib, loggedIn, update } = useLibrary();
  const navigate = useNavigate();
  const path = animePath(animeId);
  const seasons = useMemo(() => Array.from(new Set(episodes.map((e) => e.season))).toSorted((a, b) => a - b), [episodes]);
  const currentSeason = episodes.find((e) => e.id === currentId)?.season;
  const [season, setSeason] = useState(currentSeason ?? seasons[0] ?? 1);
  const [q, setQ] = useState("");

  const needle = q.trim().toLowerCase();
  const shown = episodes
    .filter((e) => movie || e.season === season) // filme da API vem sem temporada (null)
    .toSorted((a, b) => a.number - b.number)
    .filter((e) => !needle || `${episodeLabel(e, movie)} ${e.number} ${e.title ?? ""}`.toLowerCase().includes(needle));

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
    update((l) => setWatched(l, path, season, shown.map((e) => e.number), true));
    toast.success("Episódios marcados como vistos.");
  };

  return (
    <div>
      {markAll && !movie && (
        <div className="mb-4 flex justify-end">
          <button onClick={markAllSeen} className="inline-flex items-center gap-2 rounded-[4px] bg-[#ffc107] px-3 py-1.5 text-base text-[#212529] hover:bg-[#e0a800]">
            <EyeOff className="h-[18px] w-[18px]" /> Marcar todos como Visto
          </button>
        </div>
      )}
      <div className="mb-4 overflow-hidden rounded-[4px]">
        {/* Filme não tem temporada: sem abas de temporada e sem pesquisa. */}
        {!movie && seasons.length > 1 && (
          <div className="no-scrollbar flex overflow-x-auto border border-[rgba(52,51,60,0.74)] bg-[#242327]">
            {seasons.map((s) => (
              <button
                key={s}
                onClick={() => setSeason(s)}
                className={`shrink-0 px-5 py-2.5 text-base ${s === season ? "bg-[var(--ba-bar)] text-white" : "text-[#c3c3c3] hover:bg-[#2d2c33]"}`}
              >
                Temporada {s}
              </button>
            ))}
          </div>
        )}
        {!movie && <div className="border border-[rgba(52,51,60,0.74)] bg-[#242327] px-5 py-3">
          <input
            value={q}
            onChange={(ev) => setQ(ev.target.value)}
            placeholder="Pesquisar..."
            aria-label="Pesquisar episódio"
            className="h-[38px] w-full rounded-[4px] bg-[#403f49] px-3 py-1.5 text-base text-white outline-hidden placeholder:text-white/50"
          />
        </div>}
        <ul className="max-h-[562px] overflow-y-auto">
          {shown.map((e) => {
            const seen = isWatched(lib, path, e.season, e.number);
            const active = e.id === currentId;
            return (
              <li
                key={e.id}
                className={`flex items-center justify-between border border-t-0 border-[rgba(52,51,60,0.74)] px-5 py-3 text-[#c3c3c3] transition-colors duration-[600ms] hover:bg-[#2d2c33] hover:text-white ${active ? "bg-[#2d2c33] text-white" : "bg-[#242327]"}`}
              >
                <span className={`min-w-0 flex-1 truncate text-base font-medium ${seen ? "opacity-50" : ""}`} title={e.title ?? undefined}>
                  {episodeLabel(e, movie)}
                </span>
                <button
                  onClick={() => toggle(e)}
                  aria-pressed={seen}
                  aria-label="Visto"
                  className="ml-[5px] inline-flex shrink-0 items-center gap-2 rounded-[3px] bg-[#ffc107] px-2.5 py-[5px] text-[14.4px] text-[#212529] transition-colors duration-[600ms] hover:bg-[#e0a800]"
                >
                  {seen ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />} <span className="max-md:hidden">Visto</span>
                </button>
                <Link
                  to="/assistir/$animeId/$episodeId"
                  params={{ animeId, episodeId: e.id }}
                  aria-label="Assistir"
                  className="ml-[5px] inline-flex shrink-0 items-center gap-2 rounded-[3px] bg-[var(--ba-btn)] px-2.5 py-[5px] text-[14.4px] text-white transition-colors duration-[600ms] hover:bg-[var(--ba-btn-hover)]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> <span className="max-md:hidden">Assistir</span>
                </Link>
              </li>
            );
          })}
          {shown.length === 0 && <li className="px-5 py-6 text-center text-sm text-white/50">Nenhum episódio.</li>}
        </ul>
      </div>
    </div>
  );
}
