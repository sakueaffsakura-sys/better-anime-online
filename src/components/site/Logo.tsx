import { Link } from "@tanstack/react-router";

// Logo em texto no estilo do clássico: "BETTER" branco em cima, "ANIME" prateado com o "A" azul, sombra forte.
export function Logo() {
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
