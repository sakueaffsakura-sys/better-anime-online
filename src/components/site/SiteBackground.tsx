import { useEffect, useState, type ReactNode } from "react";
import { capaOf, useSiteConfig } from "@/lib/siteConfig";

/** Raiz do site: aplica a cor escolhida no painel (Natal = destaques vermelhos, Original = azul). */
export function ThemeRoot({ children }: { children: ReactNode }) {
  const natal = useSiteConfig()?.site_color === "natal";
  return (
    <div data-theme={natal ? "natal" : "padrao"} className="ba-theme relative isolate flex min-h-screen flex-col">
      {children}
    </div>
  );
}

// Capa do topo (painel > Aparência), como o "banner-background" clássico: imagem em 70% da altura
// da tela, bem apagada, sumindo em degradê para o fundo. No Natal sem capa no painel, usa a árvore
// de Natal do site. Sem imagem, usa as listras na cor escolhida.
export function SiteBackground() {
  const cfg = useSiteConfig();
  const image = capaOf(cfg);
  const stripe = cfg?.bg_stripe_color ?? "#1B3A6B";
  // "Escurecimento" do painel: 80% deixa a imagem com 20% de opacidade, como no original.
  const opacity = 1 - (cfg?.site_bg_dim ?? 80) / 100;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70vh] overflow-hidden">
      {image ? (
        <img src={image} alt="" className="h-full w-full object-cover" style={{ opacity }} />
      ) : (
        <div
          className="absolute inset-0"
          style={{ backgroundImage: `repeating-linear-gradient(135deg, transparent 0 3.3px, ${stripe}61 3.3px 4.5px)` }}
        />
      )}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#131219] to-[rgba(34,38,47,0)]" />
    </div>
  );
}

type Flake = { left: number; size: number; opacity: number; dx: number; duration: number; delay: number };

// Neve ligada no painel: flocos caindo por cima da página (não bloqueia cliques). Some com "reduzir movimento".
export function Snow() {
  const cfg = useSiteConfig();
  const [flakes, setFlakes] = useState<Flake[]>([]);
  const on = cfg?.site_snow ?? false;
  const amount = cfg?.site_snow_amount ?? 40;

  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFlakes([]);
      return;
    }
    setFlakes(
      Array.from({ length: Math.round(amount * 0.8) }, () => {
        const duration = 7 + Math.random() * 9;
        return {
          left: Math.random() * 100,
          size: 8 + Math.random() * 14,
          opacity: 0.45 + Math.random() * 0.5,
          dx: (Math.random() - 0.5) * 80,
          duration,
          delay: -Math.random() * duration,
        };
      }),
    );
  }, [on, amount]);

  if (flakes.length === 0) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className={`absolute -top-8 select-none text-white ${f.dx < 0 ? "snow-left" : "snow-right"}`}
          style={{
            left: `${f.left}%`,
            fontSize: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
