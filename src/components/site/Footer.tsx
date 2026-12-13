import { Link } from "@tanstack/react-router";
import { PLAY_STORE, PRIVACY } from "@/lib/api";
import { safeLink, useSiteConfig } from "@/lib/siteConfig";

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

const SOCIAL = [
  { key: "link_facebook", label: "Facebook", color: "#1877f2", path: "M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10.3 3.5 10.3 6v2H8v3h2.3v11H14V11h2.6l.4-3Z" },
  { key: "link_instagram", label: "Instagram", color: "#e1306c", path: "M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21 7c-.1-1.6-.4-3-1.6-4.2S16.6 1.1 15 1H9C7.4 1.1 6 1.5 4.8 2.7S3.1 5.4 3 7v10c.1 1.6.5 3 1.7 4.2S7.4 22.9 9 23h6c1.6-.1 3-.5 4.2-1.7s1.6-2.6 1.7-4.2V7Zm-2 11.6a3.1 3.1 0 0 1-1.7 1.7c-1.2.5-4 .4-5.3.4s-4.1.1-5.3-.4a3.1 3.1 0 0 1-1.7-1.7C4.5 17.4 4.6 14.6 4.6 13.3V10.7c0-1.3-.1-4.1.4-5.3a3.1 3.1 0 0 1 1.7-1.7C7.9 3.2 10.7 3.3 12 3.3s4.1-.1 5.3.4a3.1 3.1 0 0 1 1.7 1.7c.5 1.2.4 4 .4 5.3v2.6c0 1.3.1 4.1-.4 5.3Z" },
  { key: "link_twitter", label: "Twitter", color: "#1da1f2", path: "M22 5.9c-.7.3-1.5.5-2.3.6.8-.5 1.5-1.3 1.8-2.2-.8.5-1.7.8-2.6 1-1.6-1.7-4.4-1.7-6 0-1 1-1.4 2.5-1.1 3.9-3.3-.2-6.4-1.7-8.5-4.3-1.1 1.9-.5 4.3 1.3 5.5-.6 0-1.3-.2-1.8-.5 0 2 1.4 3.7 3.3 4.1-.6.2-1.3.2-1.9.1.5 1.7 2.1 2.9 3.9 2.9-1.7 1.3-3.8 2-5.9 2H1c2 1.3 4.3 2 6.6 2 8 0 12.4-6.6 12.4-12.4v-.6c.8-.6 1.5-1.3 2-2.1Z" },
] as const;

// Ícones das redes configuradas no painel (aba Aparência); sem link, o ícone não aparece.
function SocialLinks() {
  const cfg = useSiteConfig();
  const links = SOCIAL.map((s) => ({ ...s, url: safeLink(cfg?.[s.key] ?? "") })).filter((s) => s.url);
  if (links.length === 0) return null;
  return (
    <div className="flex gap-2">
      {links.map((s) => (
        <a key={s.key} href={s.url} target="_blank" rel="noreferrer" aria-label={s.label} className="hover:brightness-125">
          <svg viewBox="0 0 24 24" className="h-[30px] w-[30px]" style={{ fill: s.color }} aria-hidden="true"><path d={s.path} /></svg>
        </a>
      ))}
    </div>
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
        <SocialLinks />
      </div>
    </footer>
  );
}
