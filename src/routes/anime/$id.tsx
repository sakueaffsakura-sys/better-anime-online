import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart, Play, Share2 } from "lucide-react";
import { toast } from "sonner";
import { animeQuery, titleOf, yearOf, type AnimeDetail } from "@/lib/api";
import { animePath, isFavorite, toggleFavorite, useLibrary } from "@/lib/library";
import { ScrollRow } from "@/components/site/Rows";
import { EpisodeList } from "@/components/site/EpisodeList";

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
    ["Tipo", d.format === "movie" ? "Filme" : "Anime"],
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

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copiado!");
      }
    } catch {
      // Compartilhamento cancelado pela pessoa.
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            {isMovie ? "Filme" : "Anime"}{h.runtime ? ` - Duração: ${h.runtime} min` : ""}
          </p>
          <h1 className="mt-6 text-3xl font-bold md:text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ano - <span className="text-foreground">{yearOf(h.published_at)}</span> &nbsp; Qualidade - <span className="text-foreground">FULL HD</span>
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={favorite}
              aria-label={fav ? "Remover dos favoritos" : "Favoritar"}
              aria-pressed={fav}
              className={`flex h-10 w-10 items-center justify-center rounded-full ${fav ? "bg-gold text-gold-foreground" : "bg-gold/30 text-gold hover:bg-gold/50"}`}
            >
              <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
            </button>
            <button onClick={() => void share()} aria-label="Compartilhar" className="flex h-10 w-10 items-center justify-center rounded-full bg-card hover:bg-accent">
              <Share2 className="h-4 w-4" />
            </button>
            {(resume ?? first) && (
              <Link
                to="/assistir/$animeId/$episodeId"
                params={{ animeId: id, episodeId: resume?.episodeId ?? String(first?.id) }}
                className="ml-2 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                <Play className="h-4 w-4" />
                {resume ? `Continuar ${resume.season > 1 ? `T${resume.season} ` : ""}EP ${resume.episode}` : isMovie ? "Assistir filme" : "Assistir"}
              </Link>
            )}
          </div>
          {h.synopsis && <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">{h.synopsis}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {h.genres?.map((g) => (
              <span key={g} className="rounded border border-border px-2.5 py-1 text-xs">{g}</span>
            ))}
          </div>
          <dl className="mt-5 space-y-1 text-sm">
            {infoRows(data).map(([k, v]) => (
              <div key={k}>
                <dt className="inline text-muted-foreground">{k}: </dt>
                <dd className="inline font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        {h.poster_src && <img src={h.poster_src} alt={title} className="mx-auto w-48 rounded-md md:w-full" />}
      </div>

      <div className="mt-10">
        <EpisodeList key={id} animeId={id} episodes={data.episodes} />
      </div>

      <ScrollRow title={data.relations?.items.length ? "Coleção" : ""} items={data.relations?.items ?? []} />
      <ScrollRow title="Animes parecidos" items={data.recommendations?.items ?? []} />
    </div>
  );
}
