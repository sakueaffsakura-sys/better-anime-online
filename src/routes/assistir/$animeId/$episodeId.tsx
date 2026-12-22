import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { animeQuery, buildSources, episodeQuery, introOf, titleOf, variantsQuery, yearOf, type Stream, type VideoSource } from "@/lib/api";
import { customMediaQuery, manualIntroQuery, partnerQuery, pcloudQuery, useEpisodeRating } from "@/lib/episodeExtras";
import { animePath, isWatched, recordHistory, setWatched, useLibrary } from "@/lib/library";
import { RatingRow, VideoPlayer, type PlayerEpisode } from "@/components/site/VideoPlayer";
import { EmbedPlayer } from "@/components/site/EmbedPlayer";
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
type Choice = {
  label: string;
  kind: "api" | "video" | "embed" | "partner" | "pcloud";
  url: string;
  mediaId: number | null;
  qualities: string[];
  chapters: Stream["chapters"];
  // pCloud: o player que ele substituiu no mesmo idioma, usado se o pCloud falhar (ex.: tráfego do mês acabou).
  fallback?: Choice;
};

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

  const ordered = useMemo(
    () => (anime.data?.episodes ?? []).toSorted((a, b) => a.season - b.season || a.number - b.number),
    [anime.data],
  );
  const index = ordered.findIndex((e) => e.id === episodeId);
  const current = ordered[index];
  const prev = index > 0 ? ordered[index - 1] : undefined;
  const next = index >= 0 ? ordered[index + 1] : undefined;
  const season = current?.season ?? episode.data?.season ?? 1;
  const number = current?.number ?? episode.data?.number ?? 1;

  // Idiomas: os da API e os players próprios do painel (aba Mídias); o do painel vence no mesmo idioma.
  const custom = useQuery(customMediaQuery(animeId));
  const choices = useMemo<Choice[]>(() => {
    const list: Choice[] = (episode.data?.streams ?? [])
      .filter((s) => !s.is_offline && s.url.startsWith("https://"))
      .map((s) => ({ label: labelOf(s.audio), kind: "api", url: s.url, mediaId: null, qualities: s.qualities ?? [], chapters: s.chapters ?? null }));
    for (const m of custom.data ?? []) {
      if (m.season !== season || m.number !== number) continue;
      const c: Choice = { label: labelOf(m.audio), kind: m.kind, url: m.url, mediaId: m.id, qualities: [], chapters: null };
      const i = list.findIndex((x) => x.label === c.label);
      const old = i >= 0 ? list[i] : undefined;
      if (old && c.kind === "pcloud") c.fallback = old;
      if (i >= 0) list[i] = c;
      else list.push(c);
    }
    return list;
  }, [episode.data, custom.data, season, number]);
  const picked = choices.find((c) => c.label === lang) ?? choices[0];
  const pcloud = useQuery(pcloudQuery(picked?.kind === "pcloud" ? picked.url : null));
  // Se o pCloud não entregar o vídeo, volta para o player da API/parceiro do mesmo idioma.
  const stream = picked?.kind === "pcloud" && pcloud.isError && picked.fallback ? picked.fallback : picked;
  // Qualidades do vídeo escolhido (uma por fonte), para o player não depender da playlist misturada.
  const variants = useQuery(variantsQuery(stream?.kind === "api" ? stream.url : ""));
  const partner = useQuery(partnerQuery(stream?.kind === "partner" ? stream.mediaId : null));
  const sources = useMemo<VideoSource[]>(() => {
    if (!stream) return [];
    if (stream.kind === "partner") return partner.data ? [{ url: partner.data.url, label: "Padrão", height: 0 }] : [];
    if (stream.kind === "pcloud") return pcloud.data ? [{ url: pcloud.data, label: "Padrão", height: 0 }] : [];
    if (stream.kind !== "api") return [{ url: stream.url, label: "Padrão", height: 0 }];
    return buildSources(stream.url, variants.data ?? []);
  }, [stream, variants.data, partner.data, pcloud.data]);
  const sourcesReady =
    !stream ||
    (stream.kind === "partner" ? !partner.isPending : stream.kind === "pcloud" ? !pcloud.isPending : stream.kind !== "api" || variants.isFetched);
  const waiting = (!episode.data && !episode.error) || custom.isPending;

  const title = anime.data ? titleOf(anime.data.hero.titles) : episode.data ? titleOf(episode.data.anime.titles) : "";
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

  const movie = anime.data?.format === "movie";
  const label = current ? episodeLabel(current, movie) : `Episódio ${String(number).padStart(2, "0")}`;
  const runtime = durationText(anime.data?.hero.runtime);

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-6 sm:px-6 xl:px-8">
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
      ) : stream?.kind === "pcloud" && pcloud.isError ? (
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
        <div className="ml-auto flex items-center gap-2">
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
