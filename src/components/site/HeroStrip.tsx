import { tmdb } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { animeQuery, titleOf, type AnimeItem } from "@/lib/api";

const runtimeText = (min?: number | null) => {
  if (!min) return "24 min";
  return min >= 60 ? `${Math.floor(min / 60)} hr ${min % 60} min` : `${min} min`;
};

// Uma capa dos destaques, como o clássico: 1/6 da largura (1/4 no celular), 300px de altura, véu escuro.
// No mouse (hover) ou ao tocar no celular, cresce para 500px (as outras encolhem) e o painel com gradiente
// entra pela esquerda; no celular o "Assistir" é que abre o anime.
function HeroCard({ item, index, active, onTap }: { item: AnimeItem; index: number; active: boolean; onTap: () => void }) {
  // Detalhes (gêneros, sinopse) só quando o cartão abre: antes eram 6 pedidos extras ao abrir a página.
  const [peek, setPeek] = useState(false);
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = card.current;
    if (!el || peek) return;
    const open = () => setPeek(true);
    el.addEventListener("pointerenter", open);
    el.addEventListener("focusin", open);
    return () => {
      el.removeEventListener("pointerenter", open);
      el.removeEventListener("focusin", open);
    };
  }, [peek]);
  const { data } = useQuery({ ...animeQuery(item.id), enabled: peek || active });
  const hero = data?.hero;
  const title = titleOf(item.titles);
  const image = item.poster_src ?? item.backdrop_src ?? hero?.backdrop_src;
  const genres = item.genres ?? hero?.genres ?? [];
  const synopsis = item.synopsis ?? hero?.synopsis;
  const open = "group-hover:left-0 group-data-[active=true]:left-0";
  // No computador o painel abre no hover; o clique só abre por toque ou teclado.
  const byTouch = useRef(false);
  return (
    <article
      data-active={active}
      ref={card}
      className="group relative h-[300px] w-[16.6667%] min-w-0 overflow-hidden transition-all duration-[600ms] hover:w-[500px] data-[active=true]:w-[500px] max-md:w-1/4 max-md:[&:nth-child(n+5)]:hidden"
    >
      {image && (
        <img
          src={tmdb(image, "w500")}
          alt={title}
          decoding="async"
          loading={index < 3 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="pointer-events-none absolute inset-0 z-[1] bg-black/40" />
      {/* Toque no celular: mostra o painel (no computador o painel aparece no hover). */}
      <button
        type="button"
        aria-label={`Ver detalhes de ${title}`}
        aria-expanded={active}
        className="absolute inset-0 z-[2] h-full w-full cursor-default"
        onPointerDown={(e) => {
          byTouch.current = e.pointerType !== "mouse";
        }}
        onClick={(e) => {
          if (byTouch.current || e.detail === 0) onTap();
        }}
      />
      <div className={`pointer-events-none absolute top-0 z-[3] h-full w-full bg-[linear-gradient(0deg,rgba(11,11,14,0.9)_0,rgba(11,11,14,0.8)_22%,rgba(7,6,10,0.7)_58%,rgba(7,6,10,0.65)_100%)] transition-[left] duration-[600ms] -left-[1000px] ${open}`} />
      <div className={`pointer-events-none absolute top-0 z-[4] h-full w-full pl-5 pt-[15px] transition-[left] duration-[600ms] -left-[1000px] ${open}`}>
        <p className="flex items-center gap-1 pb-1 text-[11.2px]">
          <Clock className="h-3 w-3" /> {runtimeText(item.runtime ?? hero?.runtime)}
        </p>
        <div className="flex flex-wrap gap-1">
          {genres.slice(0, 4).map((g) => (
            <span key={g} className="inline-block rounded-[25px] border border-white/60 px-[9px] text-[11.2px] font-light text-white/90">{g}</span>
          ))}
        </div>
        <h3 className="w-4/5 truncate py-5 text-[19.2px] font-light">{title}</h3>
        {synopsis && (
          <p className="line-clamp-6 max-w-[70%] text-[12.8px] leading-[19.2px] text-[#e0dede] max-sm:line-clamp-4">{synopsis}</p>
        )}
        <div className="pt-[25px]">
          <Link
            to="/anime/$id"
            params={{ id: item.id }}
            tabIndex={active ? 0 : undefined}
            className="pointer-events-auto inline-block rounded-[25px] bg-[var(--ba)] px-[19px] py-2 text-[12.8px] font-semibold uppercase tracking-[1px] text-white shadow-[0_0_30px_0_var(--ba-glow)] transition-shadow duration-[600ms] hover:shadow-[0_0_38px_0_var(--ba-glow)] max-sm:px-[13px] max-sm:py-[7px] max-sm:text-[11.2px]"
          >
            Assistir
          </Link>
        </div>
      </div>
    </article>
  );
}

// Destaques: 6 capas de ponta a ponta (4 no celular). Tocar fora fecha o painel aberto.
export function HeroStrip({ items }: { items: AnimeItem[] }) {
  const [active, setActive] = useState<string | null>(null);
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!active) return;
    const away = (e: PointerEvent) => {
      if (e.target instanceof Node && strip.current?.contains(e.target)) return;
      setActive(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [active]);
  return (
    <section ref={strip} aria-label="Destaques" className="flex overflow-hidden">
      {items.slice(0, 6).map((it, i) => (
        <HeroCard key={it.id} item={it} index={i} active={active === it.id} onTap={() => setActive(it.id)} />
      ))}
    </section>
  );
}
