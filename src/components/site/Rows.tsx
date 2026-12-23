import { tmdb } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Play, Plus, PlusCircle } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { titleOf, type AnimeItem } from "@/lib/api";
import type { HistoryItem } from "@/lib/library";
import { audioShort, PosterCard } from "./PosterCard";
import { isFinal } from "./Badges";

const pad = (n: number) => String(n).padStart(2, "0");
const idOf = (path: string) => path.replace(/^\/anime\//, "");

// Card de episódio (Últimos lançamentos): imagem 16:9, selos de áudio, título e "T2 • Episódio 05" embaixo.
export function EpisodeCard({ item }: { item: AnimeItem }) {
  const title = titleOf(item.titles);
  const ep = item.number ? `${item.season && item.season > 1 ? `T${item.season} • ` : ""}Episódio ${pad(item.number)}` : "";
  const image = item.still_src ?? item.backdrop_src ?? item.poster_src;
  const audio = audioShort(item.audio);
  return (
    <Link to="/episodio/$episodeId" params={{ episodeId: item.id }} title={`${title}${ep ? ` - ${ep}` : ""}`} className="group block min-w-0">
      <div className="relative aspect-video overflow-hidden rounded-md bg-[var(--surface)] ring-1 ring-white/5 transition duration-300 group-hover:ring-2 group-hover:ring-[var(--ba)]">
        {image && (
          <img src={tmdb(image, "w500")} alt={title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />
        <div className="absolute right-2 top-2 flex gap-1">
          {isFinal(item.status) && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase">Final</span>}
          {audio && <span className="rounded bg-black/70 px-1.5 py-0.5 text-[10.5px] font-semibold backdrop-blur-sm">{audio}</span>}
        </div>
        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--ba)] opacity-0 shadow-[0_0_28px_var(--ba-glow)] transition duration-300 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
        </span>
      </div>
      <h3 className="mt-2 truncate text-[14px] font-medium text-white">{title}</h3>
      {ep && <p className="truncate text-[12.5px] text-[var(--dim)]">{ep}</p>}
    </Link>
  );
}

// Card de "Continuar assistindo": imagem 16:9 com barra de progresso e o episódio onde parou.
export function ContinueCard({ item, onRemove }: { item: HistoryItem; onRemove?: () => void }) {
  const pct = item.duration > 0 ? Math.min(100, Math.round((item.position / item.duration) * 100)) : 0;
  const ep = `${item.season > 1 ? `T${item.season} • ` : ""}Episódio ${pad(item.episode)}`;
  const body = (
    <>
      <div className="relative aspect-video overflow-hidden rounded-md bg-[var(--surface)] ring-1 ring-white/5 transition duration-300 group-hover:ring-2 group-hover:ring-[var(--ba)]">
        {item.ref.image && <img src={tmdb(item.ref.image, "w500")} alt={item.ref.title} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_25%]" />}
        <div className="absolute inset-0 bg-black/30" />
        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 ring-2 ring-white/80 transition group-hover:bg-[var(--ba)] group-hover:ring-transparent">
          <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
        </span>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60"><div className="h-full bg-[var(--ba)]" style={{ width: `${pct}%` }} /></div>
      </div>
      <h3 className="mt-2 truncate text-[14px] font-medium text-white">{item.ref.title}</h3>
      <p className="truncate text-[12.5px] text-[var(--dim)]">{ep}{item.language ? ` • ${item.language}` : ""}</p>
    </>
  );
  return (
    <div className="group relative min-w-0">
      {item.episodeId ? (
        <Link to="/assistir/$animeId/$episodeId" params={{ animeId: idOf(item.ref.path), episodeId: item.episodeId }} className="block">{body}</Link>
      ) : (
        <Link to="/anime/$id" params={{ id: idOf(item.ref.path) }} className="block">{body}</Link>
      )}
      {onRemove && (
        <button
          onClick={onRemove}
          aria-label={`Tirar ${item.ref.title} de Continuar assistindo`}
          className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white opacity-0 transition hover:bg-red-600 focus:opacity-100 group-hover:opacity-100 max-md:opacity-100"
        >
          ✕
        </button>
      )}
    </div>
  );
}

// Título de seção do clássico: ícone ⊕ na cor do tema, texto fino com brilho e o botão "Ver mais" à direita.
export function SectionTitle({ title, more, moreLabel = "Ver mais" }: { title: string; more?: "/lancamentos" | "/animes" | "/filmes" | "/perfil"; moreLabel?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="flex items-center text-base font-light [text-shadow:0_0_16px_#fff]">
        <PlusCircle className="mr-2.5 h-4 w-4 shrink-0 fill-[var(--ba)] text-[#131219] [text-shadow:none]" /> {title}
      </h2>
      {more && (
        <Link to={more} className="inline-flex shrink-0 items-center gap-2 rounded-[4px] bg-[var(--ba-btn)] px-3 py-1.5 text-base text-white hover:bg-[var(--ba-btn-hover)]">
          <Plus className="h-4 w-4" strokeWidth={3} /> {moreLabel}
        </Link>
      )}
    </div>
  );
}

/** Linha que rola para o lado, com setas no computador. [width] é a largura de cada card. */
export function Row({ children, width = "w-[150px] sm:w-[170px] lg:w-[184px]" }: { children: ReactNode[]; width?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  const arrow =
    "absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-[var(--ba)] group-hover/row:flex";
  return (
    <div className="group/row relative">
      <button type="button" aria-label="Voltar" onClick={() => scroll(-1)} className={`${arrow} -left-3`}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <div ref={track} className="row-scroll no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:gap-4 xl:mx-0 xl:px-0">
        {children.map((c, i) => (
          <div key={i} className={`shrink-0 ${width}`}>{c}</div>
        ))}
      </div>
      <button type="button" aria-label="Avançar" onClick={() => scroll(1)} className={`${arrow} -right-3`}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

/** Linha de obras com título, como no clássico (Coleção, Animes parecidos). */
export function ScrollRow({ title, items }: { title: string; items: AnimeItem[] }) {
  if (items.length === 0 || !title) return null;
  return (
    <section className="my-10">
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      <Row>{items.map((it, i) => <PosterCard key={`${it.id}-${i}`} item={it} />)}</Row>
    </section>
  );
}
