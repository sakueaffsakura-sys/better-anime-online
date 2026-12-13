import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { animeQuery, episodeQuery, titleOf } from "@/lib/api";
import { animePath, recordHistory, setWatched, useLibrary } from "@/lib/library";
import { VideoPlayer } from "@/components/site/VideoPlayer";
import { EpisodeList, episodeLabel } from "@/components/site/EpisodeList";
import { Comments } from "@/components/site/Comments";

export const Route = createFileRoute("/assistir/$animeId/$episodeId")({
  head: () => ({
    meta: [
      { title: "Assistir - Better Anime" },
      { name: "description", content: "Assista ao episódio no Better Anime." },
      { property: "og:title", content: "Assistir - Better Anime" },
      { property: "og:description", content: "Assista ao episódio no Better Anime." },
      { property: "og:type", content: "video.episode" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WatchPage,
});

const LANG_KEY = "ba_audio";
const labelOf = (audio: string) => (audio.toLowerCase().startsWith("dub") ? "Dublado" : audio.toLowerCase().startsWith("leg") ? "Legendado" : "Original");

function readLang() {
  try {
    return window.localStorage.getItem(LANG_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveLang(value: string) {
  try {
    window.localStorage.setItem(LANG_KEY, value);
  } catch {
    // Sem armazenamento local: a escolha vale só nesta página.
  }
}

function WatchPage() {
  const { animeId, episodeId } = Route.useParams();
  const navigate = useNavigate();
  const anime = useQuery(animeQuery(animeId));
  const episode = useQuery(episodeQuery(episodeId));
  const { lib, loggedIn, update } = useLibrary();
  const [lang, setLang] = useState("");

  useEffect(() => setLang(readLang()), []);

  const streams = useMemo(() => (episode.data?.streams ?? []).filter((s) => !s.is_offline && s.url.startsWith("https://")), [episode.data]);
  const stream = streams.find((s) => labelOf(s.audio) === lang) ?? streams[0];

  const ordered = useMemo(
    () => (anime.data?.episodes ?? []).toSorted((a, b) => a.season - b.season || a.number - b.number),
    [anime.data],
  );
  const index = ordered.findIndex((e) => e.id === episodeId);
  const current = ordered[index];
  const prev = index > 0 ? ordered[index - 1] : undefined;
  const next = index >= 0 ? ordered[index + 1] : undefined;

  const title = anime.data ? titleOf(anime.data.hero.titles) : episode.data ? titleOf(episode.data.anime.titles) : "";
  const season = current?.season ?? episode.data?.season ?? 1;
  const number = current?.number ?? episode.data?.number ?? 1;
  const path = animePath(animeId);
  const poster = anime.data?.hero.poster_src ?? episode.data?.anime.poster_src ?? "";

  const resume = lib.history.find((h) => h.ref.path === path && h.episodeId === episodeId);
  const startAt = resume ? resume.position / 1000 : 0;

  const onProgress = useCallback(
    (position: number, duration: number) => {
      if (!loggedIn || !title) return;
      const done = duration > 0 && position / duration >= 0.9;
      update((l) => ({
        ...recordHistory(l, {
          ref: { path, title, image: poster },
          season,
          episode: number,
          episodeId,
          episodeTitle: current?.title ?? episode.data?.title ?? "",
          language: stream ? labelOf(stream.audio) : "",
          position,
          duration,
          time: Date.now(),
          hidden: false,
        }),
        ...(done ? setWatched(l, path, season, [number], true) : {}),
      }));
    },
    [loggedIn, title, update, path, poster, season, number, episodeId, current?.title, episode.data?.title, stream],
  );

  const onEnded = useCallback(() => {
    if (next) void navigate({ to: "/assistir/$animeId/$episodeId", params: { animeId, episodeId: next.id } });
  }, [next, navigate, animeId]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-3 text-sm text-muted-foreground">
        <Link to="/anime/$id" params={{ id: animeId }} className="hover:text-foreground">{title || "Anime"}</Link>
        {current && <span> / {season > 1 ? `Temporada ${season} • ` : ""}{episodeLabel(current, anime.data?.format === "movie")}</span>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          {episode.error ? (
            <p className="flex aspect-video items-center justify-center rounded-md bg-card text-muted-foreground">{episode.error.message}</p>
          ) : !episode.data ? (
            <div className="aspect-video animate-pulse rounded-md bg-card" />
          ) : stream ? (
            <VideoPlayer key={stream.url} src={stream.url} startAt={startAt} onProgress={onProgress} onEnded={onEnded} />
          ) : (
            <p className="flex aspect-video items-center justify-center rounded-md bg-card text-muted-foreground">
              Este episódio ainda não está disponível.
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {streams.map((s) => {
              const label = labelOf(s.audio);
              const active = s === stream;
              return (
                <button
                  key={s.url}
                  onClick={() => {
                    setLang(label);
                    saveLang(label);
                  }}
                  className={`rounded-md px-4 py-2 text-sm font-semibold ${active ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}`}
                >
                  {label}
                </button>
              );
            })}
            <div className="ml-auto flex gap-2">
              {prev && (
                <Link to="/assistir/$animeId/$episodeId" params={{ animeId, episodeId: prev.id }} className="inline-flex items-center gap-1 rounded-md bg-card px-3 py-2 text-sm hover:bg-accent">
                  <ChevronLeft className="h-4 w-4" /> Anterior
                </Link>
              )}
              {next && (
                <Link to="/assistir/$animeId/$episodeId" params={{ animeId, episodeId: next.id }} className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
                  Próximo <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
          <h1 className="mt-6 text-2xl font-bold">{title}</h1>
          {current && <p className="text-muted-foreground">{episodeLabel(current, anime.data?.format === "movie")}</p>}
          <Comments episodeKey={`${path}:${season}:${number}`} />
        </div>
        <aside>
          {anime.data && <EpisodeList key={animeId} animeId={animeId} episodes={anime.data.episodes} currentId={episodeId} compact />}
        </aside>
      </div>
    </div>
  );
}
