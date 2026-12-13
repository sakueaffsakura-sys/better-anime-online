import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/registrar")({
  head: () => ({
    meta: [
      { title: "Registrar - Better Anime" },
      { name: "description", content: "Registrar" },
      { property: "og:title", content: "Registrar - Better Anime" },
      { property: "og:description", content: "Registrar" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <div className="mx-auto max-w-xl px-4 py-16 text-center text-muted-foreground">Em breve.</div>,
});
