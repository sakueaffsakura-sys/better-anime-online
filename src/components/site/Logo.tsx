import { Link } from "@tanstack/react-router";

// Logo do site (public/logo.png, 163x72, já com sombra).
// O logo enviado no painel continua valendo para o app; o site usa sempre este arquivo.
export function Logo() {
  return (
    <Link to="/" aria-label="Better Anime - início" className="shrink-0">
      <img
        src="/logo.png"
        alt="Better Anime"
        width={163}
        height={72}
        className="h-[72px] w-[163px] object-contain max-md:h-12 max-md:w-auto"
      />
    </Link>
  );
}
