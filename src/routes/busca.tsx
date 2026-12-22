import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { searchQuery } from "@/lib/api";
import { GridSkeleton, PosterGrid } from "@/components/site/PosterCard";

export const Route = createFileRoute("/busca")({
  validateSearch: z.object({ q: z.string().default("").catch("") }),
  head: () => ({
    meta: [
      { title: "Busca - Better Anime" },
      { name: "description", content: "Pesquise animes e filmes." },
      { property: "og:title", content: "Busca - Better Anime" },
      { property: "og:description", content: "Pesquise animes e filmes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Busca,
});

function Busca() {
  const { q } = Route.useSearch();
  const { data, isLoading } = useQuery(searchQuery(q, 1));
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8 py-8">
      <h1 className="mb-6 text-[26px] font-extrabold tracking-tight">Resultados para “{q}”</h1>
      {isLoading ? <GridSkeleton /> : <PosterGrid items={data?.data ?? []} />}
    </div>
  );
}
