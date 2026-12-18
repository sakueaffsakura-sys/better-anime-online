import { tmdb } from "@/lib/utils";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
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
  if (alt.length === 0) alt.push(titleOf(h.titles));
  return [
    ["Título Alternativo", alt.join(" / ")],
    ["Episódios", d.format === "movie" ? "" : String(d.episodes.length)],
    ["Estado", h.status ? (STATUS[h.status] ?? h.status) : ""],
    ["Idioma", h.audio ?? ""],
    ["Tipo", d.format === "movie" ? "Filme" : (d.format ?? "TV").toUpperCase()],
    ["Classificação", h.age_rating ? (/^\d+$/.test(h.age_rating) ? `${h.age_rating} anos` : h.age_rating) : ""],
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
    <div className="mx-auto max-w-[1140px] px-4 xl:px-0 pb-10 pt-12">
      <div className="flex gap-5 max-md:flex-col-reverse max-md:gap-0">
        <div className="min-w-0 flex-1">
          <p className="pr-[3px] text-[14.4px] font-light text-[#e1e1e1]">
            {isMovie ? "Filme" : "Anime"}{runtime ? <> - Duração: <span className="text-white">{runtime}</span></> : null}
          </p>
          <h1 className="w-[90%] pt-12 text-[35.2px] font-medium leading-[42.24px]">{title}</h1>
          <p className="pr-[3px] text-[14.4px] font-light text-[#e1e1e1]">
            Ano - <span className="text-white">{yearOf(h.published_at)}</span>&nbsp;&nbsp; Qualidade - <span className="text-white">HD</span>
          </p>
          <div className="my-5 flex items-center">
            <button
              onClick={favorite}
              aria-label={fav ? "Remover dos favoritos" : "Favoritar"}
              aria-pressed={fav}
              className={`mr-2.5 flex h-10 w-10 items-center justify-center rounded-[28px] text-white shadow-[0_0_30px_0_rgba(0,0,0,0.2)] ${fav ? "bg-[#ffc107]" : "bg-[rgba(255,193,7,0.5)]"}`}
            >
              <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
            </button>
            <ShareButtons title={title} />
          </div>
          {h.synopsis && <p className="mb-2.5 mt-[35px] max-w-[75%] text-[14.4px] font-light leading-[21.6px] text-[#e1e1e1] max-lg:max-w-[80%] max-lg:text-base max-lg:leading-6 max-md:max-w-full">{h.synopsis}</p>}
          <div className="mb-2.5 flex max-w-[600px] flex-wrap">
            {h.genres?.map((g) => (
              <span key={g} className="mb-2.5 mr-2.5 inline-block cursor-default rounded-[5px] border border-white/20 px-2.5 py-[5px] text-xs transition-all duration-300 hover:border-[var(--ba-bar)] hover:bg-[var(--ba-bar)] hover:shadow-[0_0_30px_0_var(--ba-bar)]">{g}</span>
            ))}
          </div>
          <dl className="text-[14.4px] font-light leading-[21.6px]">
            {infoRows(data).map(([k, v]) => (
              <div key={k}>
                <dt className="inline pr-[3px] text-[#e1e1e1]">{k}:</dt>
                <dd className="inline font-normal text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex w-[250px] shrink-0 flex-col items-center max-lg:w-[173px] max-md:mx-auto max-md:pb-10">
          {h.poster_src && <img src={tmdb(h.poster_src, "w342")} alt={title} decoding="async" className="h-[250px] w-[185px] rounded-[6px] object-cover max-lg:w-[173px]" />}
          {h.score ? (
            <p className="mt-2.5 w-full rounded-[11px] border border-white/40 py-0.5 text-center text-[14.4px] font-light">Nota {h.score.toFixed(1)}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-10">
        <EpisodeList key={id} animeId={id} episodes={data.episodes} movie={isMovie} markAll />
      </div>

      <ScrollRow title={data.relations?.items.length ? "Coleção" : ""} items={data.relations?.items ?? []} />
      <ScrollRow title="Animes parecidos" items={data.recommendations?.items ?? []} />
    </div>
  );
}
