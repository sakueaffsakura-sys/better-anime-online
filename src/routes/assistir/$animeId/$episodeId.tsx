import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { animeQuery, buildSources, episodeQuery, introOf, titleOf, variantsQuery, yearOf } from "@/lib/api";
import { manualIntroQuery, useEpisodeRating } from "@/lib/episodeExtras";
import { animePath, isWatched, recordHistory, setWatched, useLibrary } from "@/lib/library";
import { RatingRow, VideoPlayer, type PlayerEpisode } from "@/components/site/VideoPlayer";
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
  const [listOpen, setListOpen] = useState(true);
  // Posição levada para o outro idioma (painel "Idioma e legendas" do player).
  const [carry, setCarry] = useState<number | null>(null);
  const [reportRequest, setReportRequest] = useState<{ n: number; reason?: string }>({ n: 0 });

  useEffect(() => setLang(readLang()), []);

  const streams = useMemo(() => (episode.data?.streams ?? []).filter((s) => !s.is_offline && s.url.startsWith("https://")), [episode.data]);
  const stream = streams.find((s) => labelOf(s.audio) === lang) ?? streams[0];
  // Qualidades do vídeo escolhido (uma por fonte), para o player não depender da playlist misturada.
  const variants = useQuery(variantsQuery(stream?.url ?? ""));
  const sources = useMemo(() => (stream ? buildSources(stream.url, variants.data ?? []) : []), [stream, variants.data]);
  const sourcesReady = !stream || variants.isFetched;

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

  const movie = anime.data?.format === "movie";
  const label = current ? episodeLabel(current, movie) : `Episódio ${String(number).padStart(2, "0")}`;
  const runtime = durationText(anime.data?.hero.runtime);

  return (
    <div className="mx-auto max-w-[1140px] px-4 xl:px-0 pb-10 pt-12">
      <p className="pr-[3px] text-[14.4px] font-light text-[#e1e1e1]">
        {movie ? "Filme" : "Anime"}{runtime ? <> - Duração: <span className="text-white">{runtime}</span></> : null}
      </p>
      <div className="flex flex-wrap items-center pt-5">
        <h1 className="text-[35.2px] font-medium leading-[42.24px]">
          <Link to="/anime/$id" params={{ id: animeId }}>{title || "…"}</Link>
        </h1>
        <span className="pl-2.5 text-base font-light"><span className="pr-2.5">-</span>{label}</span>
      </div>
      <p className="pr-[3px] text-[14.4px] font-light text-[#e1e1e1]">
        Ano - <span className="text-white">{yearOf(anime.data?.hero.published_at)}</span>&nbsp;&nbsp; Qualidade - <span className="text-white">HD</span>
      </p>
      <div className="my-5 flex items-center">
        <ShareButtons title={`${title} - ${label}`} />
      </div>

      <div className="mb-4 mt-2 flex items-center justify-between">
        {prev ? (
          <Link to="/assistir/$animeId/$episodeId" params={{ animeId, episodeId: prev.id }} className="flex items-center gap-2.5 text-[17.92px] text-white/[0.67] hover:text-white">
            <span className="flex h-[45px] w-[45px] items-center justify-center rounded-[30px] border border-white text-white"><ArrowLeft className="h-[18px] w-[18px]" strokeWidth={3} /></span>
            Anterior
          </Link>
        ) : <span />}
        {next && (
          <Link to="/assistir/$animeId/$episodeId" params={{ animeId, episodeId: next.id }} className="flex items-center gap-2.5 text-[17.92px] text-white/[0.67] hover:text-white">
            Próximo
            <span className="flex h-[45px] w-[45px] items-center justify-center rounded-[30px] border border-white text-white"><ArrowRight className="h-[18px] w-[18px]" strokeWidth={3} /></span>
          </Link>
        )}
      </div>

      {episode.error ? (
        <p className="flex aspect-video items-center justify-center bg-black/40 text-white/60">{episode.error.message}</p>
      ) : !episode.data ? (
        <div className="aspect-video animate-pulse bg-black/40" />
      ) : stream && !sourcesReady ? (
        <div className="aspect-video animate-pulse bg-black/40" />
      ) : stream ? (
        <VideoPlayer
          key={stream.url}
          sources={sources}
          startAt={startAt}
          title={movie ? label : `T${season}:E${number} "${current?.title || label}"`}
          subtitle={title}
          season={season}
          number={number}
          episodes={playerEpisodes}
          currentId={episodeId}
          languages={streams.map((s) => labelOf(s.audio))}
          language={labelOf(stream.audio)}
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
        <p className="flex aspect-video items-center justify-center bg-black/40 text-white/60">Este episódio ainda não está disponível.</p>
      )}

      <div className="mt-3 min-[672px]:hidden">
        <RatingRow rating={rating} onRate={(v) => void rate(v)} onReport={() => openReport()} />
      </div>

      <div className="mt-[9px] flex flex-wrap">
        {streams.map((s) => {
          const name = labelOf(s.audio);
          const active = s === stream;
          return (
            <button
              key={s.url}
              onClick={() => {
                setCarry(null);
                setLang(name);
                saveLang(name);
              }}
              className={`mr-2 rounded-[4px] border px-3 py-1.5 text-base ${active ? "border-[#007bff] bg-[#007bff] text-white" : "border-[#6c757d] text-[#6c757d] hover:bg-[#6c757d] hover:text-white"}`}
            >
              {name}
            </button>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        {stream?.qualities?.length ? (
          <span className="rounded-[28px] border border-white/40 px-5 py-0.5 text-[14.4px] font-light leading-[28px]">Até {stream.qualities.at(-1)?.replace(/-x264$/, "")}</span>
        ) : <span />}
        <ReportProblem episodeKey={episodeKey} animePath={path} animeTitle={title} episodeLabel={label} request={reportRequest} />
      </div>

      <section className="mt-[30px]">
        <button
          onClick={() => setListOpen((v) => !v)}
          aria-expanded={listOpen}
          className={`flex w-full items-center justify-between rounded-t-[4px] bg-[var(--ba-bar)] px-5 py-3 text-base text-white ${listOpen ? "" : "rounded-b-[4px]"}`}
        >
          Lista de Episódios
          {listOpen ? <ArrowUp className="h-[18px] w-[18px]" strokeWidth={3} /> : <ArrowDown className="h-[18px] w-[18px]" strokeWidth={3} />}
        </button>
        {listOpen && anime.data && (
          <EpisodeList key={animeId} animeId={animeId} episodes={anime.data.episodes} currentId={episodeId} movie={movie} />
        )}
      </section>

      <Comments episodeKey={episodeKey} />
    </div>
  );
}
