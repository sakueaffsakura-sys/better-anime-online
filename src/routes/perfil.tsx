import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Perfil - Better Anime" },
      { name: "description", content: "Perfil" },
      { property: "og:title", content: "Perfil - Better Anime" },
      { property: "og:description", content: "Perfil" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <div className="mx-auto max-w-xl px-4 py-16 text-center text-muted-foreground">Em breve.</div>,
});
