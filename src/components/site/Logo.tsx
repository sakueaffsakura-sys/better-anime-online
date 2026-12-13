import { Link } from "@tanstack/react-router";
import { useSiteConfig } from "@/lib/siteConfig";

// Logo em texto no estilo do clássico: "BETTER" branco em cima, "ANIME" prateado com o "A" azul, sombra forte.
export function Logo() {
  const logo = useSiteConfig()?.logo_url;
  // Logo enviado no painel (aba Aparência) tem prioridade sobre o logo em texto.
  if (logo)
    return (
      <Link to="/" aria-label="Better Anime - início" className="shrink-0">
        <img src={logo} alt="Better Anime" className="h-[72px] w-auto max-w-[180px] object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.8)] max-md:h-12" />
      </Link>
    );
  return (
    <Link
      to="/"
      aria-label="Better Anime - início"
      className="flex shrink-0 select-none flex-col font-['Orbitron'] font-black leading-[0.92] [text-shadow:0_4px_6px_rgba(0,0,0,0.85)]"
    >
      <span className="text-[31px] tracking-[0.04em] text-white max-md:text-[21px]">BETTER</span>
      <span className="text-[31px] tracking-[0.04em] max-md:text-[21px]">
        <span className="text-[#2f63ff]">A</span>
        <span className="bg-linear-to-b from-[#f2f2f5] to-[#9a9aa6] bg-clip-text text-transparent">NIME</span>
      </span>
    </Link>
  );
}
