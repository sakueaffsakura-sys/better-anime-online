import { createFileRoute } from "@tanstack/react-router";
import { GooglePlayBadge } from "@/components/site/Footer";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato - Better Anime" },
      { name: "description", content: "Fale com o Better Anime." },
      { property: "og:title", content: "Contato - Better Anime" },
      { property: "og:description", content: "Fale com o Better Anime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="mb-4 text-3xl font-bold">Contato</h1>
      <p className="mb-8 text-muted-foreground">Fale com a equipe pelo aplicativo Better Anime.</p>
      <GooglePlayBadge />
    </div>
  ),
});
