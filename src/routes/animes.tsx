import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Catalog, type CatalogSearch } from "@/components/site/Catalog";

export const Route = createFileRoute("/animes")({
  validateSearch: z.object({
    page: z.number().default(1).catch(1),
    genre: z.string().optional(),
    lang: z.string().optional(),
    q: z.string().optional(),
    year: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Assistir animes online - Better Anime" },
      { name: "description", content: "Catálogo de animes do Better Anime." },
      { property: "og:title", content: "Assistir animes online - Better Anime" },
      { property: "og:description", content: "Catálogo de animes do Better Anime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const s: CatalogSearch = { page: search.page };
  if (search.genre) s.genre = search.genre;
  if (search.lang) s.lang = search.lang;
  if (search.q) s.q = search.q;
  if (search.year) s.year = search.year;
  return <Catalog key={JSON.stringify(s)} kind="animes" search={s} onSearch={(n) => void navigate({ search: n })} />;
}
