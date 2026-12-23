import { ChevronLeft, ChevronRight, Globe, Lock } from "lucide-react";
import type { Episode } from "@/lib/api";
import type { Choice } from "@/lib/useEpisodeStream";

const pad = (n: number) => String(n).padStart(2, "0");

/** Nome curto do episódio para a sala ("T1 • Episódio 05", ou "Filme"). */
export const roomEpisodeLabel = (e: Pick<Episode, "season" | "number" | "title" | "audio">, movie: boolean) =>
  movie ? e.title || "Filme" : `T${e.season} • Episódio ${pad(e.number)}`;

const chip = (on: boolean) => `h-9 rounded-full px-3.5 text-[13.5px] font-medium transition ${on ? "bg-[var(--ba)] text-white" : "bg-white/5 text-white/75 ring-1 ring-white/10 hover:text-white"}`;

/** Controles do dono da sala: episódio, idioma e se a sala aparece na lista da comunidade. */
export function RoomControls({
  episodes,
  currentId,
  movie,
  choices,
  language,
  isPublic,
  onEpisode,
  onLanguage,
  onPublic,
}: {
  episodes: Episode[];
  currentId: string;
  movie: boolean;
  choices: Choice[];
  language: string;
  isPublic: boolean;
  onEpisode: (e: Episode) => void;
  onLanguage: (label: string) => void;
  onPublic: (v: boolean) => void;
}) {
  const i = episodes.findIndex((e) => e.id === currentId);
  const prev = i > 0 ? episodes[i - 1] : undefined;
  const next = i >= 0 ? episodes[i + 1] : undefined;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#1b1c24] px-3 py-2.5 ring-1 ring-white/10">
      <span className="mr-1 text-[12.5px] font-semibold uppercase tracking-wide text-white/45">Você controla</span>
      {!movie && episodes.length > 1 && (
        <div className="flex items-center gap-1">
          <button type="button" disabled={!prev} onClick={() => prev && onEpisode(prev)} aria-label="Episódio anterior" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10 hover:bg-white/15 disabled:opacity-40">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <select
            value={currentId}
            onChange={(e) => {
              const ep = episodes.find((x) => x.id === e.target.value);
              if (ep) onEpisode(ep);
            }}
            aria-label="Episódio da sala"
            className="h-9 max-w-[220px] rounded-full bg-white/5 px-3 text-[13.5px] ring-1 ring-white/10 [&>option]:bg-[#1b1c24]"
          >
            {episodes.map((e) => (
              <option key={e.id} value={e.id}>
                {roomEpisodeLabel(e, movie)}
                {e.title && !/^epis[oó]dio\s*\d+$/i.test(e.title.trim()) ? ` — ${e.title}` : ""}
              </option>
            ))}
          </select>
          <button type="button" disabled={!next} onClick={() => next && onEpisode(next)} aria-label="Próximo episódio" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10 hover:bg-white/15 disabled:opacity-40">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
      {choices.length > 1 &&
        choices.map((c) => (
          <button key={c.url} type="button" aria-pressed={c.label === language} onClick={() => onLanguage(c.label)} className={chip(c.label === language)}>
            {c.label}
          </button>
        ))}
      <button type="button" onClick={() => onPublic(!isPublic)} aria-pressed={isPublic} className={`ml-auto inline-flex items-center gap-1.5 ${chip(false)}`} title={isPublic ? "Aparece em Salas da comunidade" : "Só entra quem tem o link"}>
        {isPublic ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
        {isPublic ? "Sala pública" : "Só com o link"}
      </button>
    </div>
  );
}
