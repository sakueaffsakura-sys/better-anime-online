// Player de outro site (cadastrado no painel como "embed"): fica dentro da página, no mesmo espaço 16:9.
export function EmbedPlayer({ url, title }: { url: string; title: string }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      <iframe
        src={url}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        // Sem pop-ups de anúncio e sem poder mudar a página do site; o player de fora roda normalmente.
        sandbox="allow-scripts allow-presentation"
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  );
}
