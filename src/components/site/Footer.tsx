import { Link } from "@tanstack/react-router";
import { PLAY_STORE, PRIVACY } from "@/lib/api";

// Selo "Disponível no Google Play" no estilo oficial (fundo preto, borda cinza).
export function GooglePlayBadge() {
  return (
    <a
      href={PLAY_STORE}
      target="_blank"
      rel="noreferrer"
      aria-label="Disponível no Google Play"
      className="inline-flex h-[46px] items-center gap-2 rounded-[7px] border border-[#a6a6a6] bg-black px-3 text-white hover:brightness-125"
    >
      <svg viewBox="0 0 24 26" className="h-7 w-6" aria-hidden="true">
        <path fill="#00d7fe" d="M1 1.2 13.2 13 1 24.8c-.4-.3-.6-.8-.6-1.4V2.6c0-.6.2-1.1.6-1.4Z" />
        <path fill="#ffce00" d="m17.3 8.9-4.1 4.1 4.1 4.1 4.6-2.6c1.3-.8 1.3-2.2 0-3l-4.6-2.6Z" />
        <path fill="#ff3a44" d="M1 24.8c.4.4 1.1.5 1.9 0l14.4-7.7-4.1-4.1L1 24.8Z" />
        <path fill="#00f076" d="M1 1.2 13.2 13l4.1-4.1L2.9 1.2C2.1.7 1.4.8 1 1.2Z" />
      </svg>
      <span className="leading-none">
        <span className="block text-[8px] uppercase tracking-wide">Disponível no</span>
        <span className="block text-[17px] font-medium">Google Play</span>
      </span>
    </a>
  );
}

export function Footer() {
  return (
    <footer className="relative mt-16 overflow-hidden bg-linear-to-b from-transparent via-[#0d0f18] to-[#0b0c14]">
      {/* Céu noturno com lua, desenhado em CSS. */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_115%,#5c6680_0,#2a3045_18%,transparent_42%),radial-gradient(ellipse_at_15%_90%,#1c2131_0,transparent_45%),radial-gradient(ellipse_at_85%_90%,#1c2131_0,transparent_45%)]" />
      {/* Lua: disco escuro com a borda iluminada, como no fundo do clássico. */}
      <div className="absolute left-1/2 top-[30%] h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#1a1f2e_0,#1a1f2e_58%,#59637d_66%,rgba(89,99,125,0.25)_70%,transparent_76%)] opacity-80" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_at_8%_100%,#3a4256_0,transparent_45%),radial-gradient(ellipse_at_92%_100%,#3a4256_0,transparent_45%)] opacity-70" />
      <div className="relative mx-auto flex max-w-[1140px] flex-col items-center gap-4 px-4 py-14 text-center">
        <div>
          <Link to="/" className="text-[30px] font-normal text-white">Better Anime</Link>
          <p className="mt-1 text-[11px] text-white/70">© Copyright Better Anime 2026 - Todos os direitos reservados</p>
        </div>
        <nav aria-label="Mapa do site" className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-[15px] text-white">
          <Link to="/" className="hover:text-primary">Home</Link>
          <Link to="/animes" className="hover:text-primary">Animes</Link>
          <a href={PRIVACY} target="_blank" rel="noreferrer" className="hover:text-primary">Política de Privacidade</a>
          <Link to="/termos" className="hover:text-primary">Termos de Uso</Link>
          <Link to="/contato" className="hover:text-primary">Contato</Link>
        </nav>
        <GooglePlayBadge />
      </div>
    </footer>
  );
}
