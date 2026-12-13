import { Link } from "@tanstack/react-router";
import { PLAY_STORE, PRIVACY } from "@/lib/api";

export function GooglePlayBadge() {
  return (
    <a
      href={PLAY_STORE}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-3 rounded-lg border border-border bg-badge px-4 py-2 hover:border-primary"
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
        <path fill="currentColor" className="text-primary" d="M3.6 2.3 13.8 12 3.6 21.7c-.4-.2-.6-.6-.6-1.1V3.4c0-.5.2-.9.6-1.1Z" />
        <path fill="currentColor" className="text-gold" d="m17.2 8.6-3.4 3.4 3.4 3.4 3.8-2.2c.9-.5.9-1.9 0-2.4l-3.8-2.2Z" />
        <path fill="currentColor" className="text-foreground" d="M3.6 2.3c.3-.2.8-.2 1.2 0l12.4 6.3-3.4 3.4L3.6 2.3Zm0 19.4 10.2-9.7 3.4 3.4-12.4 6.3c-.4.2-.9.2-1.2 0Z" />
      </svg>
      <span className="leading-tight">
        <span className="block text-[10px] uppercase text-muted-foreground">Disponível no</span>
        <span className="block text-base font-semibold">Google Play</span>
      </span>
    </a>
  );
}

export function Footer() {
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-border">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_70%)]" />
      <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-12 text-center">
        <div>
          <Link to="/" className="text-3xl font-light">Better Anime</Link>
          <p className="mt-1 text-xs text-muted-foreground">© Copyright Better Anime 2026 - Todos os direitos reservados</p>
        </div>
        <nav aria-label="Mapa do site" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
          <Link to="/" className="hover:text-primary">Início</Link>
          <Link to="/animes" className="hover:text-primary">Animes</Link>
          <Link to="/lancamentos" className="hover:text-primary">Lançamentos</Link>
          <a href={PRIVACY} target="_blank" rel="noreferrer" className="hover:text-primary">Política de Privacidade</a>
          <Link to="/contato" className="hover:text-primary">Contato</Link>
        </nav>
        <GooglePlayBadge />
      </div>
    </footer>
  );
}
