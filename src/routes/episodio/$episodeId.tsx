import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { episodeQuery } from "@/lib/api";

export const Route = createFileRoute("/episodio/$episodeId")({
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

// "Últimos Lançamentos" traz o id do episódio: aqui descobrimos o anime e abrimos o player.
function EpisodeRedirect() {
  const { episodeId } = Route.useParams();
  const navigate = useNavigate();
  const { data, error } = useQuery(episodeQuery(episodeId));

  useEffect(() => {
    if (data) void navigate({ to: "/assistir/$animeId/$episodeId", params: { animeId: data.anime.id, episodeId }, replace: true });
  }, [data, navigate, episodeId]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8 py-16 text-center text-muted-foreground">
      {error ? (
        <>
          <p>{error.message}</p>
          <Link to="/" className="mt-3 inline-block text-primary">Voltar para o início</Link>
        </>
      ) : (
        <p>Abrindo episódio...</p>
      )}
    </div>
  );
}
