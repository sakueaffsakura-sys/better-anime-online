import { Link } from "@tanstack/react-router";
import { PLAY_STORE, PRIVACY } from "@/lib/api";
import { Logo } from "./Logo";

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
    <footer className="mt-16 border-t border-border diagonal-texture">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-10 md:flex-row md:justify-between">
        <div className="flex flex-col items-center gap-2 md:items-start">
          <Logo />
          <p className="text-sm font-semibold">Better Anime</p>
          <p className="text-xs text-muted-foreground">© Better Anime 2026</p>
        </div>
        <nav className="flex flex-wrap justify-center gap-5 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Home</Link>
          <Link to="/animes" className="hover:text-foreground">Animes</Link>
          <a href={PRIVACY} target="_blank" rel="noreferrer" className="hover:text-foreground">Política de Privacidade</a>
          <Link to="/contato" className="hover:text-foreground">Contato</Link>
        </nav>
        <GooglePlayBadge />
      </div>
    </footer>
  );
}
