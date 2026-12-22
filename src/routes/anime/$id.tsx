import { tmdb } from "@/lib/utils";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Heart, Play, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { animeQuery, titleOf, yearOf, type AnimeDetail } from "@/lib/api";
import { animePath, isCompleted, isFavorite, toggleCompleted, toggleFavorite, useLibrary } from "@/lib/library";
import { ScrollRow, SectionTitle } from "@/components/site/Rows";
import { EpisodeList } from "@/components/site/EpisodeList";
import { audioShort } from "@/components/site/PosterCard";
import { durationText, ShareButtons } from "@/components/site/ShareButtons";

export const Route = createFileRoute("/anime/$id")({
  head: () => ({
    meta: [
      { title: "Anime - Better Anime" },
      { name: "description", content: "Detalhes do anime no Better Anime." },
      { property: "og:title", content: "Anime - Better Anime" },
      { property: "og:description", content: "Detalhes do anime no Better Anime." },
      { property: "og:type", content: "video.tv_show" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AnimePage,
});

const STATUS: Record<string, string> = { airing: "Em lançamento", completed: "Completo", upcoming: "Em breve" };

function altTitle(d: AnimeDetail) {
  const h = d.hero;
  return [h.titles.JP, h.titles.US].filter((t): t is string => !!t && t !== titleOf(h.titles)).join(" / ");
}

function chips(d: AnimeDetail) {
  const h = d.hero;
  const movie = d.format === "movie";
  return [
    yearOf(h.published_at),
    movie ? "Filme" : (d.format ?? "TV").toUpperCase(),
    movie ? durationText(h.runtime) : d.episodes.length ? `${d.episodes.length} episódios` : "",
    h.status ? (STATUS[h.status] ?? h.status) : "",
    h.age_rating ? (/^\d+$/.test(h.age_rating) ? `${h.age_rating}+` : h.age_rating) : "",
  ].filter(Boolean);
}

function AnimePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data, error } = useQuery(animeQuery(id));
  const { lib, loggedIn, update } = useLibrary();
  const [more, setMore] = useState(false);

  if (error) return <p className="py-24 text-center text-[var(--dim)]">{error.message}</p>;
  if (!data) return <div className="mx-auto my-8 h-[420px] max-w-[1280px] animate-pulse rounded-2xl bg-white/[0.03]" />;

  const h = data.hero;
  const title = titleOf(h.titles);
  const path = animePath(id);
  const fav = isFavorite(lib, path);
  const done = isCompleted(lib, path);
  const isMovie = data.format === "movie";
  const ref = { path, title, image: h.poster_src ?? "" };
  const ordered = data.episodes.toSorted((a, b) => a.season - b.season || a.number - b.number);
  const resume = lib.history.find((x) => x.ref.path === path && x.episodeId && ordered.some((e) => e.id === x.episodeId));
  const target = resume ? ordered.find((e) => e.id === resume.episodeId) : (ordered.find((e) => e.id === h.first_episode?.id) ?? ordered[0]);
  const audio = audioShort(h.audio);
  const alt = altTitle(data);

  const needLogin = () => {
    toast.info("Entre na sua conta para salvar na sua lista.");
    void navigate({ to: "/login" });
  };
  const favorite = () => (loggedIn ? update((l) => toggleFavorite(l, ref)) : needLogin());
  const complete = () => (loggedIn ? update((l) => toggleCompleted(l, ref)) : needLogin());
  const backdrop = h.backdrop_src ?? h.poster_src;

  return (
    <div className="pb-10">
      <section className="relative -mt-16 overflow-hidden">
        {backdrop && <img src={tmdb(backdrop, "w1280")} alt="" decoding="async" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[50%_20%] opacity-60" />}
        <div className="absolute inset-0 bg-linear-to-t from-[var(--page)] via-[var(--page)]/80 to-black/40" />
        <div className="absolute inset-0 bg-linear-to-r from-[var(--page)]/90 to-transparent" />
        <div className="relative mx-auto flex max-w-[1280px] gap-8 px-4 pb-10 pt-28 max-md:flex-col max-md:items-center max-md:gap-6 sm:px-6 md:pt-32 xl:px-8">
          <div className="w-[190px] shrink-0 md:w-[240px]">
            {h.poster_src ? (
              <img src={tmdb(h.poster_src, "w342")} alt={title} decoding="async" className="aspect-[2/3] w-full rounded-xl object-cover shadow-2xl ring-1 ring-white/10" />
            ) : (
              <div className="aspect-[2/3] w-full rounded-xl bg-white/5" />
            )}
          </div>
          <div className="min-w-0 flex-1 max-md:text-center">
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--ba-text)]">{isMovie ? "Filme" : "Anime"}</p>
            <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-tight sm:text-[40px]">{title}</h1>
            {alt && <p className="mt-1 text-[14px] text-white/55">{alt}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2 max-md:justify-center">
              {h.score ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-[13px] font-semibold text-amber-300"><Star className="h-3.5 w-3.5 fill-current" /> {h.score.toFixed(1)}</span>
              ) : null}
              {audio && <span className="rounded-full bg-[var(--ba-soft)] px-2.5 py-1 text-[13px] font-semibold text-[var(--ba-text)]">{audio}</span>}
              {chips(data).map((c) => (
                <span key={c} className="rounded-full bg-white/10 px-2.5 py-1 text-[13px] text-white/85">{c}</span>
              ))}
            </div>
            {h.genres && h.genres.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13.5px] text-white/60 max-md:justify-center">
                {h.genres.map((g) => <span key={g}>{g}</span>)}
              </div>
            )}
            {h.synopsis && (
              <div className="mt-4 max-w-[760px] max-md:mx-auto">
                <p className={`text-[15px] leading-7 text-white/80 ${more ? "" : "line-clamp-4"}`}>{h.synopsis}</p>
                {h.synopsis.length > 280 && (
                  <button onClick={() => setMore((v) => !v)} className="mt-1 text-[14px] font-medium text-[var(--ba-text)] hover:underline">{more ? "Ler menos" : "Ler mais"}</button>
                )}
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3 max-md:justify-center">
              {target && (
                <Link
                  to="/assistir/$animeId/$episodeId"
                  params={{ animeId: id, episodeId: target.id }}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--ba)] px-7 text-[15.5px] font-semibold shadow-[0_0_30px_var(--ba-glow)] transition hover:bg-[var(--ba-hover)]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {isMovie ? (resume ? "Continuar filme" : "Assistir filme") : resume ? `Continuar T${target.season}:E${target.number}` : `Assistir E${target.number}`}
                </Link>
              )}
              <button onClick={favorite} aria-pressed={fav} className="inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 text-[15px] font-semibold ring-1 ring-white/15 transition hover:bg-white/20">
                <Heart className={`h-4 w-4 ${fav ? "fill-red-400 text-red-400" : ""}`} /> {fav ? "Favorito" : "Favoritar"}
              </button>
              <button onClick={complete} aria-pressed={done} className={`inline-flex h-12 items-center gap-2 rounded-full px-5 text-[15px] font-semibold ring-1 transition ${done ? "bg-emerald-500/20 text-emerald-200 ring-emerald-400/40" : "bg-white/10 ring-white/15 hover:bg-white/20"}`}>
                <Check className="h-4 w-4" /> {done ? "Completo" : "Marcar completo"}
              </button>
              <div className="flex">
                <ShareButtons title={title} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8">
        <section className="mt-4">
          <SectionTitle title={isMovie ? "Assistir" : "Episódios"} />
          <EpisodeList key={id} animeId={id} episodes={data.episodes} movie={isMovie} markAll fallbackImage={h.backdrop_src ?? h.poster_src ?? ""} />
        </section>
        <ScrollRow title={data.relations?.items.length ? "Coleção" : ""} items={data.relations?.items ?? []} />
        <ScrollRow title="Animes parecidos" items={data.recommendations?.items ?? []} />
      </div>
    </div>
  );
}
