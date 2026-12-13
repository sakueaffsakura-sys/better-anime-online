import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { animeQuery } from "@/lib/api";

export const Route = createFileRoute("/episodio/$animeId/$season/$number")({
  head: () => ({
    meta: [
      { title: "Abrindo episódio - Better Anime" },
      { name: "description", content: "Abrindo o episódio no Better Anime." },
      { property: "og:title", content: "Better Anime" },
      { property: "og:description", content: "Abrindo o episódio no Better Anime." },
      { property: "og:type", content: "video.episode" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EpisodeRedirect,
});

// Os cards de "Últimos Lançamentos" só trazem temporada e número: aqui achamos o episódio e abrimos o player.
function EpisodeRedirect() {
  const { animeId, season, number } = Route.useParams();
  const navigate = useNavigate();
  const { data, error } = useQuery(animeQuery(animeId));
  const ep = data?.episodes.find((e) => e.season === Number(season) && e.number === Number(number));

  useEffect(() => {
    if (ep) void navigate({ to: "/assistir/$animeId/$episodeId", params: { animeId, episodeId: ep.id }, replace: true });
    else if (data) void navigate({ to: "/anime/$id", params: { id: animeId }, replace: true });
  }, [ep, data, navigate, animeId]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 text-center text-muted-foreground">
      {error ? (
        <>
          <p>{error.message}</p>
          <Link to="/anime/$id" params={{ id: animeId }} className="mt-3 inline-block text-primary">Abrir página do anime</Link>
        </>
      ) : (
        <p>Abrindo episódio...</p>
      )}
    </div>
  );
}
