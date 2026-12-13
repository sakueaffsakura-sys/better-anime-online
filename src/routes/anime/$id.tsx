import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart, Play } from "lucide-react";
import { toast } from "sonner";
import { animeQuery, titleOf, yearOf, type AnimeDetail } from "@/lib/api";
import { animePath, isFavorite, toggleFavorite, useLibrary } from "@/lib/library";
import { ScrollRow } from "@/components/site/Rows";
import { EpisodeList } from "@/components/site/EpisodeList";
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

function infoRows(d: AnimeDetail) {
  const h = d.hero;
  const alt = [h.titles.JP, h.titles.US].filter((t): t is string => !!t && t !== titleOf(h.titles));
  return [
    ["Título Alternativo", alt.join(" / ")],
    ["Episódios", d.format === "movie" ? "" : String(d.episodes.length)],
    ["Estado", h.status ? (STATUS[h.status] ?? h.status) : ""],
    ["Idioma", h.audio ?? ""],
    ["Tipo", d.format === "movie" ? "Filme" : (d.format ?? "TV").toUpperCase()],
    ["Classificação", h.age_rating ? (/^\d+$/.test(h.age_rating) ? `${h.age_rating} anos` : h.age_rating) : ""],
    ["Nota", h.score ? h.score.toFixed(1) : ""],
  ].filter(([, v]) => v);
}

function AnimePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data, error } = useQuery(animeQuery(id));
  const { lib, loggedIn, update } = useLibrary();

  if (error) return <p className="py-16 text-center text-muted-foreground">{error.message}</p>;
  if (!data) return <div className="mx-auto my-8 h-96 max-w-7xl animate-pulse rounded-md bg-card" />;

  const h = data.hero;
  const title = titleOf(h.titles);
  const path = animePath(id);
  const fav = isFavorite(lib, path);
  const resume = lib.history.find((x) => x.ref.path === path && x.episodeId);
  const first = h.first_episode ?? data.episodes[0];
  const isMovie = data.format === "movie";

  const favorite = () => {
    if (!loggedIn) {
      toast.info("Entre na sua conta para favoritar.");
      void navigate({ to: "/login" });
      return;
    }
    update((l) => toggleFavorite(l, { path, title, image: h.poster_src ?? "" }));
  };


  const runtime = durationText(h.runtime);

  return (
    <div className="mx-auto max-w-[1140px] px-4 pb-10 pt-4">
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0 max-w-[650px]">
          <p className="text-[14px] text-white/80">
            {isMovie ? "Filme" : "Anime"}{runtime ? ` - Duração: ${runtime}` : ""}
          </p>
          <h1 className="mt-10 text-[34px] font-medium leading-tight">{title}</h1>
          <p className="text-[13px] text-white/70">
            Ano - <span className="text-white">{yearOf(h.published_at)}</span>&nbsp;&nbsp; Qualidade - <span className="text-white">HD</span>
          </p>
          <div className="mt-4 flex items-center gap-2.5">
            <button
              onClick={favorite}
              aria-label={fav ? "Remover dos favoritos" : "Favoritar"}
              aria-pressed={fav}
              className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#a07c1e] text-white hover:brightness-110"
            >
              <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
            </button>
            <ShareButtons title={title} />
            {(resume ?? first) && (
              <Link
                to="/assistir/$animeId/$episodeId"
                params={{ animeId: id, episodeId: resume?.episodeId ?? String(first?.id) }}
                className="ml-2 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold uppercase text-primary-foreground hover:bg-primary/90"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {resume ? `Continuar ${resume.season > 1 ? `T${resume.season} ` : ""}EP ${resume.episode}` : "Assistir"}
              </Link>
            )}
          </div>
          {h.synopsis && <p className="mt-6 line-clamp-5 text-[14px] leading-relaxed text-white/85">{h.synopsis}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {h.genres?.map((g) => (
              <span key={g} className="rounded-[4px] border border-white/40 px-2.5 py-1.5 text-[12px]">{g}</span>
            ))}
          </div>
          <dl className="mt-5 space-y-0.5 text-[14px]">
            {infoRows(data).map(([k, v]) => (
              <div key={k}>
                <dt className="inline text-white/60">{k}: </dt>
                <dd className="inline font-bold text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col items-center gap-2 md:pt-2">
          {h.poster_src && <img src={h.poster_src} alt={title} className="w-[185px] rounded-[4px] shadow-lg" />}
          {h.score ? (
            <span className="w-full rounded-full border border-white/50 py-1 text-center text-[14px]">Nota {h.score.toFixed(1)}</span>
          ) : null}
        </div>
      </div>

      <div className="mt-8">
        <EpisodeList key={id} animeId={id} episodes={data.episodes} movie={isMovie} markAll />
      </div>

      <ScrollRow title={data.relations?.items.length ? "Coleção" : ""} items={data.relations?.items ?? []} />
      <ScrollRow title="Animes parecidos" items={data.recommendations?.items ?? []} />
    </div>
  );
}
