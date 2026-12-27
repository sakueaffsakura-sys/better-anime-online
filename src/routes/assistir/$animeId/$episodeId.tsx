import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { introOf, yearOf } from "@/lib/api";
import { manualIntroQuery, useEpisodeRating } from "@/lib/episodeExtras";
import { useEpisodeStream } from "@/lib/useEpisodeStream";
import { animePath, isWatched, recordHistory, setWatched, useLibrary } from "@/lib/library";
import { RatingRow, VideoPlayer, type PlayerEpisode } from "@/components/site/VideoPlayer";
import { EmbedPlayer } from "@/components/site/EmbedPlayer";
import { roomEpisodeLabel } from "@/components/room/RoomControls";
import { WatchTogetherButton } from "@/components/room/WatchTogetherButton";
import { EpisodeList, episodeLabel } from "@/components/site/EpisodeList";
import { Comments } from "@/components/site/Comments";
import { ReportProblem } from "@/components/site/ReportProblem";
import { durationText, ShareButtons } from "@/components/site/ShareButtons";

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
  const { lib, loggedIn, update } = useLibrary();
  const [lang, setLang] = useState("");
  const [listOpen, setListOpen] = useState(true);
  // Posição levada para o outro idioma (painel "Idioma e legendas" do player).
  const [carry, setCarry] = useState<number | null>(null);
  const [reportRequest, setReportRequest] = useState<{ n: number; reason?: string }>({ n: 0 });

  useEffect(() => setLang(readLang()), []);

  const { anime, episode, ordered, current, prev, next, season, number, choices, picked, stream, sources, sourcesReady, waiting, pcloudFailed, pcloudSegments, title, poster, movie } =
    useEpisodeStream(animeId, episodeId, lang);
  const path = animePath(animeId);

  const resume = lib.history.find((h) => h.ref.path === path && h.episodeId === episodeId);
  const startAt = carry ?? (resume ? resume.position / 1000 : 0);
  const episodeKey = `${path}:${season}:${number}`;
  const { rating, rate } = useEpisodeRating(episodeKey, path, title);
  const manualIntro = useQuery(manualIntroQuery(path));
  const intro = introOf(stream?.chapters) ?? manualIntro.data ?? null;
  const playerEpisodes = useMemo<PlayerEpisode[]>(
    () => ordered.map((e) => ({ id: e.id, season: e.season, number: e.number, title: e.title ?? "", watched: isWatched(lib, path, e.season, e.number) })),
    [ordered, lib, path],
  );
  const openReport = (reason?: string) => setReportRequest((r) => (reason ? { n: r.n + 1, reason } : { n: r.n + 1 }));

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
          language: stream ? stream.label : "",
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

  const goTo = useCallback(
    (id: string) => {
      setCarry(null);
      void navigate({ to: "/assistir/$animeId/$episodeId", params: { animeId, episodeId: id } });
    },
    [navigate, animeId],
  );
  const onNext = useCallback(() => {
    if (next) goTo(next.id);
  }, [next, goTo]);

  const label = current ? episodeLabel(current, movie) : `Episódio ${String(number).padStart(2, "0")}`;
  const runtime = durationText(anime.data?.hero.runtime);

  return (
    <div className="mx-auto max-w-[1140px] px-4 pb-10 pt-6 xl:px-0">
      <nav aria-label="Você está em" className="mb-3 flex flex-wrap items-center gap-x-2 text-[13.5px] text-white/55">
        <Link to="/" className="hover:text-white">Início</Link>
        <span aria-hidden="true">/</span>
        <Link to="/anime/$id" params={{ id: animeId }} className="max-w-[60vw] truncate hover:text-white">{title || "…"}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-white/80">{movie ? "Filme" : label}</span>
      </nav>
      {waiting || (stream && !sourcesReady) ? (
        <div className="aspect-video animate-pulse bg-black/40" />
      ) : stream?.kind === "embed" ? (
        <EmbedPlayer key={stream.url} url={stream.url} title={`${title} - ${label}`} />
      ) : pcloudFailed ? (
        <p className="flex aspect-video items-center justify-center bg-black/40 px-4 text-center text-white/60">
          Este vídeo está indisponível no momento. Tente de novo mais tarde ou escolha outro idioma.
        </p>
      ) : stream ? (
        <VideoPlayer
          key={stream.url}
          sources={sources}
          startAt={startAt}
          title={movie ? label : `T${season}:E${number} "${current?.title || label}"`}
          subtitle={title}
          season={season}
          number={number}
          movie={movie}
          episodes={playerEpisodes}
          currentId={episodeId}
          languages={choices.map((c) => c.label)}
          language={stream.label}
          intro={intro}
          rating={rating}
          hasNext={!!next}
          onBack={() => void navigate({ to: "/anime/$id", params: { id: animeId } })}
          onNext={onNext}
          onPickEpisode={goTo}
          onLanguage={(name, pos) => {
            setCarry(pos);
            setLang(name);
            saveLang(name);
          }}
          onRate={(v) => void rate(v)}
          onReport={openReport}
          onProgress={onProgress}
        />
      ) : (
        <p className="flex aspect-video items-center justify-center bg-black/40 px-4 text-center text-white/60">
          {episode.error && !(episode.error instanceof Error && episode.error.message.startsWith("Não encontramos")) ? episode.error.message : "Este episódio ainda não está disponível."}
        </p>
      )}

      {pcloudSegments && pcloudSegments.have < pcloudSegments.total ? <UploadingNotice {...pcloudSegments} /> : null}

      <div className="mt-3 min-[672px]:hidden">
        <RatingRow rating={rating} onRate={(v) => void rate(v)} onReport={() => openReport()} />
      </div>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-tight sm:text-[26px]">
            <Link to="/anime/$id" params={{ id: animeId }} className="hover:text-[var(--ba-text)]">{title || "…"}</Link>
          </h1>
          <p className="mt-1 text-[14.5px] text-white/65">
            {movie ? "Filme" : `${season > 1 ? `Temporada ${season} • ` : ""}${label}`}
            {current?.title && !movie && !/^epis[oó]dio\s*\d+$/i.test(current.title.trim()) ? ` • ${current.title}` : ""}
            {yearOf(anime.data?.hero.published_at) ? ` • ${yearOf(anime.data?.hero.published_at)}` : ""}
            {runtime ? ` • ${runtime}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {prev && (
            <Link to="/assistir/$animeId/$episodeId" params={{ animeId, episodeId: prev.id }} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-[14px] font-medium ring-1 ring-white/15 hover:bg-white/20">
              <ArrowLeft className="h-4 w-4" /> Anterior
            </Link>
          )}
          {next && (
            <Link to="/assistir/$animeId/$episodeId" params={{ animeId, episodeId: next.id }} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--ba)] px-4 text-[14px] font-semibold hover:bg-[var(--ba-hover)]">
              Próximo <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {choices.length > 0 && <span className="mr-1 text-[13px] text-white/55">Idioma:</span>}
        {choices.map((s) => {
          const name = s.label;
          const active = s === picked;
          return (
            <button
              key={s.url}
              onClick={() => {
                setCarry(null);
                setLang(name);
                saveLang(name);
              }}
              aria-pressed={active}
              className={`rounded-full px-4 py-1.5 text-[14px] font-medium transition ${active ? "bg-[var(--ba)] text-white" : "bg-white/10 text-white/75 ring-1 ring-white/15 hover:text-white"}`}
            >
              {name}
            </button>
          );
        })}
        {stream?.qualities.length ? (
          <span className="rounded-full bg-white/5 px-3 py-1.5 text-[13px] text-white/60 ring-1 ring-white/10">Até {stream.qualities.at(-1)?.replace(/-x264$/, "")}</span>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {title && (
            <WatchTogetherButton
              getPosition={() => {
                // Onde o vídeo está agora; sem vídeo aberto, o ponto salvo no "Continuar assistindo".
                const v = document.querySelector<HTMLVideoElement>("main video");
                const at = v && v.currentTime > 1 ? v.currentTime : resume ? resume.position / 1000 : 0;
                const dur = v && Number.isFinite(v.duration) ? v.duration : resume ? resume.duration / 1000 : 0;
                return dur > 0 && at > dur - 30 ? 0 : at;
              }}
              room={{
                anime_id: animeId,
                anime_title: title,
                poster,
                backdrop: anime.data?.hero.backdrop_src ?? "",
                episode_id: episodeId,
                episode_label: current ? roomEpisodeLabel(current, movie) : movie ? "Filme" : label,
                movie,
                language: stream?.label ?? "",
              }}
            />
          )}
          <ShareButtons title={`${title} - ${label}`} />
          <ReportProblem episodeKey={episodeKey} animePath={path} animeTitle={title} episodeLabel={label} request={reportRequest} />
        </div>
      </div>

      {anime.data && (
        <section className="mt-8">
          <button
            onClick={() => setListOpen((v) => !v)}
            aria-expanded={listOpen}
            className="mb-3 flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2.5 text-[19px] font-bold">
              <span aria-hidden="true" className="h-5 w-1 rounded-full bg-[var(--ba)]" /> {movie ? "Filme" : "Episódios"}
            </span>
            {listOpen ? <ArrowUp className="h-5 w-5 text-white/70" /> : <ArrowDown className="h-5 w-5 text-white/70" />}
          </button>
          {listOpen && (
            <EpisodeList key={animeId} animeId={animeId} episodes={anime.data.episodes} currentId={episodeId} movie={movie} compact fallbackImage={anime.data.hero.backdrop_src ?? poster} />
          )}
        </section>
      )}

      <Comments episodeKey={episodeKey} />
    </div>
  );
}

const mins = (secs: number) => Math.max(1, Math.round(secs / 60));

/** Vídeo HLS do pCloud ainda subindo: o player toca até onde já tem, e o resto aparece sozinho. */
function UploadingNotice({ have, total, haveSecs, totalSecs }: { have: number; total: number; haveSecs: number; totalSecs: number }) {
  const pct = Math.round((have / Math.max(1, total)) * 100);
  return (
    <div role="status" className="mt-3 rounded-md border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[14px] text-amber-100">
      <p>
        Este vídeo ainda está sendo enviado: por enquanto dá para assistir {haveSecs ? `os primeiros ${mins(haveSecs)} min` : "o começo"}
        {totalSecs ? ` (de ${mins(totalSecs)} min)` : ""}. O resto aparece sozinho quando terminar de subir.
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
