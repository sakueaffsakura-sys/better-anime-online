import { Link } from "@tanstack/react-router";
import { logoOf, useSiteConfig } from "@/lib/siteConfig";

// Logo do site: o enviado no painel (Aparência > Site) ou o logo padrão (public/logo.png, 163x72).
export function Logo() {
  const src = logoOf(useSiteConfig());
  return (
    <Link to="/" aria-label="Better Anime - início" className="shrink-0">
      <img src={src} alt="Better Anime" className="h-[72px] w-auto max-w-[200px] object-contain max-md:h-12" />
    </Link>
  );
}
