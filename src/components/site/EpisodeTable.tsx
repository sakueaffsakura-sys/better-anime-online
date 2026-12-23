import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Episode } from "@/lib/api";
import { animePath, isWatched, setWatched, useLibrary } from "@/lib/library";
import { audioShort } from "./PosterCard";
import { episodeLabel } from "./EpisodeList";

type Props = {
  animeId: string;
  episodes: Episode[];
  movie?: boolean;
};

const PAGE = 48;

// Lista de episódios do clássico (página do anime): abas de temporada, "Pesquisar...", linhas
// "Episódio 01" com os botões amarelo (Visto) e azul (Assistir). Mostra 48 por vez para abrir rápido.
export function EpisodeTable({ animeId, episodes, movie = false }: Props) {
  const { lib, loggedIn, update } = useLibrary();
  const navigate = useNavigate();
  const path = animePath(animeId);
  const seasons = useMemo(() => Array.from(new Set(episodes.map((e) => e.season))).toSorted((a, b) => a - b), [episodes]);
  const [season, setSeason] = useState(seasons[0] ?? 1);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const needle = q.trim().toLowerCase();
  const inSeason = episodes.filter((e) => movie || e.season === season).toSorted((a, b) => a.number - b.number);
  const found = inSeason.filter((e) => !needle || `${episodeLabel(e, movie)} ${e.number} ${e.title ?? ""}`.toLowerCase().includes(needle));
  const shown = found.slice(0, limit);
  const allSeen = inSeason.length > 0 && inSeason.every((e) => isWatched(lib, path, e.season, e.number));

  const needLogin = () => {
    toast.info("Entre na sua conta para marcar episódios.");
    void navigate({ to: "/login" });
  };

  const toggle = (e: Episode) => {
    if (!loggedIn) return needLogin();
    const on = !isWatched(lib, path, e.season, e.number);
    update((l) => setWatched(l, path, e.season, [e.number], on));
  };

  const markSeason = () => {
    if (!loggedIn) return needLogin();
    const on = !allSeen;
    update((l) => setWatched(l, path, season, inSeason.map((e) => e.number), on));
    toast.success(on ? "Episódios marcados como vistos." : "Episódios desmarcados.");
  };

  const pick = (s: number) => {
    setSeason(s);
    setLimit(PAGE);
  };

  return (
    <div>
      {!movie && inSeason.length > 0 && (
        <div className="mb-4 flex justify-end">
          <button onClick={markSeason} className="inline-flex items-center gap-2 rounded-[4px] bg-[#ffc107] px-3 py-1.5 text-base text-[#212529] hover:bg-[#e0a800]">
            {allSeen ? <Eye className="h-[18px] w-[18px]" /> : <EyeOff className="h-[18px] w-[18px]" />}
            {allSeen ? "Desmarcar todos" : "Marcar todos como Visto"}
          </button>
        </div>
      )}
      <div className="mb-4 overflow-hidden rounded-[4px]">
        {!movie && seasons.length > 1 && (
          <div role="tablist" aria-label="Temporadas" className="no-scrollbar flex overflow-x-auto border border-[rgba(52,51,60,0.74)] bg-[#242327]">
            {seasons.map((s) => (
              <button
                key={s}
                role="tab"
                aria-selected={s === season}
                onClick={() => pick(s)}
                className={`shrink-0 px-5 py-2.5 text-base transition-colors ${s === season ? "bg-[var(--ba-bar)] text-white" : "text-[#c3c3c3] hover:bg-[#2d2c33]"}`}
              >
                Temporada {s}
              </button>
            ))}
          </div>
        )}
        {!movie && inSeason.length > 8 && (
          <div className="border border-t-0 border-[rgba(52,51,60,0.74)] bg-[#242327] px-5 py-3 first:border-t">
            <input
              value={q}
              onChange={(ev) => {
                setQ(ev.target.value);
                setLimit(PAGE);
              }}
              placeholder="Pesquisar..."
              aria-label="Pesquisar episódio"
              className="h-[38px] w-full rounded-[4px] bg-[#403f49] px-3 py-1.5 text-base text-white outline-hidden placeholder:text-white/50"
            />
          </div>
        )}
        <ul>
          {shown.map((e, i) => {
            const seen = isWatched(lib, path, e.season, e.number);
            const name = !movie && e.title && !/^epis[oó]dio\s*\d+$/i.test(e.title.trim()) ? e.title : "";
            const audio = audioShort(e.audio);
            return (
              <li
                key={e.id}
                className={`flex items-center justify-between border border-[rgba(52,51,60,0.74)] bg-[#242327] px-5 py-3 text-[#c3c3c3] transition-colors duration-[600ms] hover:bg-[#2d2c33] hover:text-white ${i > 0 || seasons.length > 1 || inSeason.length > 8 ? "border-t-0" : ""}`}
              >
                <span className={`min-w-0 flex-1 truncate text-base font-medium ${seen ? "opacity-50" : ""}`} title={e.title ?? undefined}>
                  {episodeLabel(e, movie)}
                  {name && <span className="font-light text-white/60"> - {name}</span>}
                  {audio && !movie && <span className="ml-2 rounded-[3px] bg-white/10 px-1.5 py-0.5 align-middle text-[11px] font-normal text-white/70">{audio}</span>}
                </span>
                <button
                  onClick={() => toggle(e)}
                  aria-pressed={seen}
                  aria-label={seen ? `Desmarcar ${episodeLabel(e, movie)}` : `Marcar ${episodeLabel(e, movie)} como visto`}
                  className="ml-[5px] inline-flex shrink-0 items-center gap-2 rounded-[3px] bg-[#ffc107] px-2.5 py-[5px] text-[14.4px] text-[#212529] transition-colors duration-[600ms] hover:bg-[#e0a800]"
                >
                  {seen ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />} <span className="max-md:hidden">Visto</span>
                </button>
                <Link
                  to="/assistir/$animeId/$episodeId"
                  params={{ animeId, episodeId: e.id }}
                  aria-label={`Assistir ${episodeLabel(e, movie)}`}
                  className="ml-[5px] inline-flex shrink-0 items-center gap-2 rounded-[3px] bg-[var(--ba-btn)] px-2.5 py-[5px] text-[14.4px] text-white transition-colors duration-[600ms] hover:bg-[var(--ba-btn-hover)]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> <span className="max-md:hidden">Assistir</span>
                </Link>
              </li>
            );
          })}
          {shown.length === 0 && (
            <li className="border border-[rgba(52,51,60,0.74)] bg-[#242327] px-5 py-6 text-center text-sm text-white/50">
              {needle ? "Nenhum episódio com esse nome." : "Nenhum episódio ainda."}
            </li>
          )}
        </ul>
        {found.length > shown.length && (
          <button
            onClick={() => setLimit((n) => n + PAGE)}
            className="w-full border border-t-0 border-[rgba(52,51,60,0.74)] bg-[#1f1e24] py-3 text-[14.4px] text-white/80 transition-colors hover:bg-[#2d2c33] hover:text-white"
          >
            Mostrar mais ({found.length - shown.length})
          </button>
        )}
      </div>
    </div>
  );
}
