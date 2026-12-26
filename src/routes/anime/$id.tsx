import { tmdb } from "@/lib/utils";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Heart, Play } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { animeQuery, titleOf, yearOf, type AnimeDetail } from "@/lib/api";
import { animePath, isCompleted, isFavorite, toggleCompleted, toggleFavorite, useLibrary } from "@/lib/library";
import { ScrollRow } from "@/components/site/Rows";
import { EpisodeTable } from "@/components/site/EpisodeTable";
import { durationText, ShareButtons } from "@/components/site/ShareButtons";

type Seo = { title: string; description: string; image: string };

// Título, sinopse e capa no HTML: o Google mostra o anime e o WhatsApp mostra a capa no link.
// Só no servidor (é o que o Google e o WhatsApp leem); no navegador não espera nada. Se a API demorar
// mais de 1,2 s ou falhar, a página abre com o texto padrão.
async function seoOf(load: () => Promise<AnimeDetail>): Promise<Seo | null> {
  if (typeof window !== "undefined") return null;
  try {
    const d = await Promise.race([load(), new Promise<never>((_, rej) => setTimeout(() => rej(new Error("lento")), 1200))]);
    const h = d.hero;
    const title = titleOf(h.titles);
    const year = yearOf(h.published_at);
    const synopsis = (h.synopsis ?? "").replace(/\s+/g, " ").trim();
    return {
      title: `${title}${year ? ` (${year})` : ""} - Assistir ${h.audio || "online"} | Better Anime`,
      description: (synopsis || `Assista ${title} ${h.audio ? h.audio.toLowerCase() : ""} no Better Anime.`).slice(0, 160),
      image: tmdb(h.backdrop_src || h.poster_src, "w780"),
    };
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/anime/$id")({
  loader: ({ params, context }) => seoOf(() => context.queryClient.ensureQueryData(animeQuery(params.id))),
  head: ({ loaderData }) => {
    const seo = loaderData ?? null;
    const title = seo?.title ?? "Anime - Better Anime";
    const description = seo?.description ?? "Detalhes do anime no Better Anime.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "video.tv_show" },
        ...(seo?.image ? [{ property: "og:image", content: seo.image }, { name: "twitter:image", content: seo.image }] : []),
        { name: "twitter:card", content: seo?.image ? "summary_large_image" : "summary" },
      ],
    };
  },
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

const roundBtn = "mr-2.5 flex h-10 w-10 items-center justify-center rounded-[28px] text-white shadow-[0_0_30px_0_rgba(0,0,0,0.2)] transition-colors";

// Página do anime no visual clássico: informações à esquerda, capa e nota à direita, lista de
// episódios com Visto/Assistir e, embaixo, Coleção e Animes parecidos.
function AnimePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data, error } = useQuery(animeQuery(id));
  const { lib, loggedIn, update } = useLibrary();
  const [more, setMore] = useState(false);

  if (error) return <p className="py-16 text-center text-muted-foreground">{error.message}</p>;
  if (!data) return <div className="mx-auto my-8 h-96 max-w-[1140px] animate-pulse rounded-md bg-card" />;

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

  const needLogin = () => {
    toast.info("Entre na sua conta para salvar na sua lista.");
    void navigate({ to: "/login" });
  };
  const favorite = () => (loggedIn ? update((l) => toggleFavorite(l, ref)) : needLogin());
  const complete = () => (loggedIn ? update((l) => toggleCompleted(l, ref)) : needLogin());
  const runtime = durationText(h.runtime);
  const long = (h.synopsis?.length ?? 0) > 420;

  return (
    <div className="mx-auto max-w-[1140px] px-4 pb-10 pt-12 xl:px-0">
      <div className="flex gap-5 max-md:flex-col-reverse max-md:gap-0">
        <div className="min-w-0 flex-1">
          <p className="pr-[3px] text-[14.4px] font-light text-[#e1e1e1]">
            {isMovie ? "Filme" : "Anime"}{runtime ? <> - Duração: <span className="text-white">{runtime}</span></> : null}
          </p>
          <h1 className="w-[90%] pt-12 text-[35.2px] font-medium leading-[42.24px] max-md:w-full max-md:pt-4 max-md:text-[28px] max-md:leading-[34px]">{title}</h1>
          <p className="pr-[3px] text-[14.4px] font-light text-[#e1e1e1]">
            Ano - <span className="text-white">{yearOf(h.published_at)}</span>&nbsp;&nbsp; Qualidade - <span className="text-white">HD</span>
          </p>
          <div className="my-5 flex flex-wrap items-center gap-y-3">
            {target && (
              <Link
                to="/assistir/$animeId/$episodeId"
                params={{ animeId: id, episodeId: target.id }}
                className="mr-3 inline-flex h-10 items-center justify-center gap-2 rounded-[25px] bg-[var(--ba)] px-5 max-sm:mb-1 max-sm:mr-0 max-sm:w-full text-[13px] font-semibold uppercase tracking-[1px] text-white shadow-[0_0_30px_0_var(--ba-glow)] transition-shadow duration-[600ms] hover:shadow-[0_0_38px_0_var(--ba-glow)]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {isMovie ? (resume ? "Continuar" : "Assistir") : resume ? `Continuar T${target.season}:E${target.number}` : `Assistir E${target.number}`}
              </Link>
            )}
            <button
              onClick={favorite}
              aria-label={fav ? "Remover dos favoritos" : "Favoritar"}
              title={fav ? "Remover dos favoritos" : "Favoritar"}
              aria-pressed={fav}
              className={`${roundBtn} ${fav ? "bg-[#ffc107]" : "bg-[rgba(255,193,7,0.5)] hover:bg-[rgba(255,193,7,0.7)]"}`}
            >
              <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
            </button>
            <button
              onClick={complete}
              aria-label={done ? "Desmarcar completo" : "Marcar como completo"}
              title={done ? "Desmarcar completo" : "Marcar como completo"}
              aria-pressed={done}
              className={`${roundBtn} ${done ? "bg-[#28a745]" : "bg-[rgba(40,167,69,0.45)] hover:bg-[rgba(40,167,69,0.65)]"}`}
            >
              <Check className="h-4 w-4" strokeWidth={3} />
            </button>
            <ShareButtons title={title} classic />
          </div>
          {h.synopsis && (
            <div className="mb-2.5 mt-[35px] max-w-[75%] max-lg:max-w-[80%] max-md:mt-5 max-md:max-w-full">
              <p className={`text-[14.4px] font-light leading-[21.6px] text-[#e1e1e1] max-lg:text-base max-lg:leading-6 ${long && !more ? "line-clamp-6" : ""}`}>{h.synopsis}</p>
              {long && (
                <button onClick={() => setMore((v) => !v)} className="mt-1 text-[14px] text-[var(--ba-text)] hover:underline">{more ? "Ler menos" : "Ler mais"}</button>
              )}
            </div>
          )}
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
        <div className="flex w-[250px] shrink-0 flex-col items-center max-lg:w-[173px] max-md:mx-auto max-md:pb-6">
          {h.poster_src ? (
            <img src={tmdb(h.poster_src, "w342")} alt={title} decoding="async" fetchPriority="high" className="h-[250px] w-[185px] rounded-[6px] object-cover max-lg:w-[173px]" />
          ) : (
            <div className="h-[250px] w-[185px] rounded-[6px] bg-white/5 max-lg:w-[173px]" />
          )}
          {h.score ? (
            <p className="mt-2.5 w-full rounded-[11px] border border-white/40 py-0.5 text-center text-[14.4px] font-light">Nota {h.score.toFixed(1)}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-10">
        <EpisodeTable key={id} animeId={id} episodes={data.episodes} movie={isMovie} />
      </div>

      <ScrollRow title={data.relations?.items.length ? "Coleção" : ""} items={data.relations?.items ?? []} />
      <ScrollRow title="Animes parecidos" items={data.recommendations?.items ?? []} />
    </div>
  );
}
