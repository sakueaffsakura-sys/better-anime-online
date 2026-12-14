import { Link } from "@tanstack/react-router";
import iconeBa from "@/assets/icone-ba-claro.png.asset.json";

// Logo do site: o símbolo BA (B branco sobre o A azul), que aparece bem sobre o fundo escuro do cabeçalho.
export function Logo() {
  return (
    <Link to="/" aria-label="Better Anime - início" className="shrink-0">
      <img src={iconeBa.url} alt="Better Anime" className="h-[72px] w-auto max-w-[200px] object-contain" />
    </Link>
  );
}
