import { Link } from "@tanstack/react-router";

// Logo em texto: "BETTER" em cima e "ANIME" embaixo com o "A" azul, com sombra como o clássico.
export function Logo() {
  return (
    <Link
      to="/"
      aria-label="Better Anime - início"
      className="flex shrink-0 select-none flex-col font-['Audiowide'] leading-[0.95] text-white [text-shadow:0_3px_6px_rgba(0,0,0,0.75)]"
    >
      <span className="text-[30px] tracking-[0.06em] max-md:text-[20px]">BETTER</span>
      <span className="text-[30px] tracking-[0.06em] max-md:text-[20px]">
        <span className="text-[#2d5bff]">A</span>NIME
      </span>
    </Link>
  );
}
