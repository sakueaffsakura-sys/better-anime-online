import { Link } from "@tanstack/react-router";
import { logoOf, useSiteConfig } from "@/lib/siteConfig";

// Logo do site: o enviado no painel (Aparência > Site) ou o logo padrão.
export function Logo() {
  const src = logoOf(useSiteConfig());
  return (
    <Link to="/" aria-label="Better Anime - início" className="shrink-0">
      <img src={src} alt="Better Anime" className="h-10 w-auto max-w-[150px] object-contain sm:h-11" />
    </Link>
  );
}
