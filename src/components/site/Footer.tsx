import { Link } from "@tanstack/react-router";
import { PLAY_STORE, PRIVACY } from "@/lib/api";
import { safeLink, useSiteConfig } from "@/lib/siteConfig";

// Selo "Disponível no Google Play" no formato oficial; ocupa 155x60 como a imagem do clássico.
export function GooglePlayBadge({ className = "" }: { className?: string }) {
  return (
    <a
      href={PLAY_STORE}
      target="_blank"
      rel="noreferrer"
      aria-label="Disponível no Google Play"
      className={`inline-flex h-[60px] w-[155px] items-center justify-center hover:brightness-125 ${className}`}
    >
      <span className="inline-flex h-[46px] w-[155px] items-center gap-2 rounded-[7px] border border-[#a6a6a6] bg-black px-2.5 text-white">
        <svg viewBox="0 0 24 26" className="h-7 w-6 shrink-0" aria-hidden="true">
          <path fill="#00d7fe" d="M1 1.2 13.2 13 1 24.8c-.4-.3-.6-.8-.6-1.4V2.6c0-.6.2-1.1.6-1.4Z" />
          <path fill="#ffce00" d="m17.3 8.9-4.1 4.1 4.1 4.1 4.6-2.6c1.3-.8 1.3-2.2 0-3l-4.6-2.6Z" />
          <path fill="#ff3a44" d="M1 24.8c.4.4 1.1.5 1.9 0l14.4-7.7-4.1-4.1L1 24.8Z" />
          <path fill="#00f076" d="M1 1.2 13.2 13l4.1-4.1L2.9 1.2C2.1.7 1.4.8 1 1.2Z" />
        </svg>
        <span className="leading-none">
          <span className="block text-[8px] uppercase tracking-wide">Disponível no</span>
          <span className="block text-[17px] font-medium">Google Play</span>
        </span>
      </span>
    </a>
  );
}

const SOCIAL = [
  { key: "link_facebook", label: "Facebook", bg: "#3B5998", path: "M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10.3 3.5 10.3 6v2H8v3h2.3v11H14V11h2.6l.4-3Z" },
  { key: "link_instagram", label: "Instagram", bg: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)", path: "M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21 7c-.1-1.6-.4-3-1.6-4.2S16.6 1.1 15 1H9C7.4 1.1 6 1.5 4.8 2.7S3.1 5.4 3 7v10c.1 1.6.5 3 1.7 4.2S7.4 22.9 9 23h6c1.6-.1 3-.5 4.2-1.7s1.6-2.6 1.7-4.2V7Zm-2 11.6a3.1 3.1 0 0 1-1.7 1.7c-1.2.5-4 .4-5.3.4s-4.1.1-5.3-.4a3.1 3.1 0 0 1-1.7-1.7C4.5 17.4 4.6 14.6 4.6 13.3V10.7c0-1.3-.1-4.1.4-5.3a3.1 3.1 0 0 1 1.7-1.7C7.9 3.2 10.7 3.3 12 3.3s4.1-.1 5.3.4a3.1 3.1 0 0 1 1.7 1.7c.5 1.2.4 4 .4 5.3v2.6c0 1.3.1 4.1-.4 5.3Z" },
  { key: "link_twitter", label: "Twitter", bg: "#03A9F4", path: "M22 5.9c-.7.3-1.5.5-2.3.6.8-.5 1.5-1.3 1.8-2.2-.8.5-1.7.8-2.6 1-1.6-1.7-4.4-1.7-6 0-1 1-1.4 2.5-1.1 3.9-3.3-.2-6.4-1.7-8.5-4.3-1.1 1.9-.5 4.3 1.3 5.5-.6 0-1.3-.2-1.8-.5 0 2 1.4 3.7 3.3 4.1-.6.2-1.3.2-1.9.1.5 1.7 2.1 2.9 3.9 2.9-1.7 1.3-3.8 2-5.9 2H1c2 1.3 4.3 2 6.6 2 8 0 12.4-6.6 12.4-12.4v-.6c.8-.6 1.5-1.3 2-2.1Z" },
] as const;

// Ícones das redes como no clássico (Facebook e Instagram em quadrado, pássaro do Twitter solto), com os links do painel (aba Aparência); sem link, o ícone não aparece.
function SocialLinks() {
  const cfg = useSiteConfig();
  const links = SOCIAL.map((s) => ({ ...s, url: safeLink(cfg?.[s.key] ?? "") })).filter((s) => s.url);
  if (links.length === 0) return null;
  return (
    <div className="flex">
      {links.map((s, i) =>
        s.key === "link_twitter" ? (
          <a key={s.key} href={s.url} target="_blank" rel="noreferrer" aria-label={s.label} className="flex h-[30px] w-[30px] items-center justify-center hover:brightness-110">
            <svg viewBox="0 0 24 24" className="h-[28px] w-[28px]" style={{ fill: "#03A9F4" }} aria-hidden="true"><path d={s.path} /></svg>
          </a>
        ) : (
          <a
            key={s.key}
            href={s.url}
            target="_blank"
            rel="noreferrer"
            aria-label={s.label}
            className={`flex h-[30px] w-[30px] items-center justify-center hover:brightness-110 ${s.key === "link_instagram" ? "rounded-[8px]" : "rounded-[4px]"} ${i === 1 ? "mx-2" : ""}`}
            style={{ background: s.bg }}
          >
            <svg viewBox="0 0 24 24" className={s.key === "link_facebook" ? "mt-1.5 h-6 w-6 fill-white" : "h-[20px] w-[20px] fill-white"} aria-hidden="true"><path d={s.path} /></svg>
          </a>
        ),
      )}
    </div>
  );
}

// Rodapé como o clássico: imagem de fundo (a capa do painel) sob um véu escuro, metade de cima
// sumindo para a cor da página, logo em texto, mapa do site, selo do Google Play e redes.
export function Footer() {
  // Fundo do rodapé do clássico (img/x1.jpg), sob o mesmo véu escuro.
  const image = "/img/x1.webp";
  return (
    <footer className="relative mt-16 flex w-full flex-col items-center overflow-hidden py-10">
      <img src={image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(11,11,14,0.9)_0,rgba(11,11,14,0.8)_22%,rgba(7,6,10,0.7)_58%,rgba(7,6,10,0.65)_100%)]" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 z-[1] h-1/2 bg-linear-to-t from-[rgba(19,18,25,0)] to-[#131219]" />
      <div className="relative z-[2] mb-[25px] flex flex-col items-center">
        <Link to="/" className="text-[32px] text-white">Better Anime</Link>
        <span className="pt-1 text-[12.8px] text-[#ccc]">© Copyright Better Anime 2026 - Todos os direitos reservados</span>
      </div>
      <nav aria-label="Mapa do site" className="relative z-[2] mb-4">
        <ul className="flex flex-wrap justify-center pb-5 max-sm:flex-col max-sm:items-center">
          <li className="pr-[15px] max-sm:pr-0"><Link to="/" className="text-[#e4e5f7] transition-colors duration-[600ms] hover:text-[#007aff]">Home</Link></li>
          <li className="pr-[15px] max-sm:pr-0"><Link to="/animes" className="text-[#e4e5f7] transition-colors duration-[600ms] hover:text-[#007aff]">Animes</Link></li>
          <li className="pr-[15px] max-sm:pr-0"><a href={PRIVACY} target="_blank" rel="noreferrer" className="text-[#e4e5f7] transition-colors duration-[600ms] hover:text-[#007aff]">Política de Privacidade</a></li>
          <li className="pr-[15px] max-sm:pr-0"><Link to="/termos" className="text-[#e4e5f7] transition-colors duration-[600ms] hover:text-[#007aff]">Termos de Uso</Link></li>
          <li><Link to="/contato" className="text-[#e4e5f7] transition-colors duration-[600ms] hover:text-[#007aff]">Contato</Link></li>
        </ul>
      </nav>
      <div className="relative z-[2] mb-2">
        <GooglePlayBadge />
      </div>
      <div className="relative z-[2]">
        <SocialLinks />
      </div>
    </footer>
  );
}
