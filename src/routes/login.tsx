import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login - Better Anime" },
      { name: "description", content: "Login" },
      { property: "og:title", content: "Login - Better Anime" },
      { property: "og:description", content: "Login" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <div className="mx-auto max-w-xl px-4 py-16 text-center text-muted-foreground">Em breve.</div>,
});
