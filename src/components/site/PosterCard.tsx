import { tmdb } from "@/lib/utils";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Heart, Info, MoreVertical, Play, X } from "lucide-react";
import { toast } from "sonner";
import { titleOf, yearOf, type AnimeItem } from "@/lib/api";
import { animePath, isCompleted, isFavorite, toggleCompleted, toggleFavorite, useLibrary, type Ref } from "@/lib/library";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** "Dub | Leg" do card (igual ao app). */
export function audioShort(audio?: string | null): string {
  const a = (audio ?? "").toLowerCase();
  const dub = a.includes("dub");
  const leg = a.includes("leg") || a.includes("sub");
  return dub && leg ? "Dub | Leg" : dub ? "Dub" : leg ? "Leg" : "";
}

const idOf = (path: string) => path.replace(/^\/anime\//, "");

type CardProps = {
  animeId: string;
  title: string;
  image: string;
  meta: string;
  eager?: boolean;
  progress?: number | null;
  extra?: { label: string; onSelect: () => void }[];
};

// Card do modelo do app: capa em pé, título embaixo, linha "Dub | Leg" e menu ⋮ (favoritar, completo).
export function MediaCard({ animeId, title, image, meta, eager = false, progress = null, extra = [] }: CardProps) {
  const { lib, loggedIn, update } = useLibrary();
  const navigate = useNavigate();
  const ref: Ref = { path: animePath(animeId), title, image };
  const fav = isFavorite(lib, ref.path);
  const done = isCompleted(lib, ref.path);
  const needLogin = () => {
    toast.info("Entre na sua conta para salvar na sua lista.");
    void navigate({ to: "/login" });
  };
  return (
    <article className="group relative min-w-0">
      <Link to="/anime/$id" params={{ id: animeId }} title={title} className="block rounded-md outline-offset-2">
        <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-[var(--surface)] ring-1 ring-white/5 transition duration-300 group-hover:ring-2 group-hover:ring-[var(--ba)]">
          {image ? (
            <img
              src={tmdb(image, "w342")}
              alt={title}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-3 text-center text-xs text-white/40">{title}</div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/35 group-hover:opacity-100">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--ba)] shadow-[0_0_28px_var(--ba-glow)]">
              <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
            </span>
          </div>
          {done && (
            <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow" title="Completo">
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
          )}
          {progress !== null && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
              <div className="h-full bg-[var(--ba)]" style={{ width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` }} />
            </div>
          )}
        </div>
        <h3 className="mt-2 truncate text-[14px] font-medium leading-5 text-white">{title}</h3>
      </Link>
      <div className="flex h-6 items-center">
        <p className="min-w-0 flex-1 truncate text-[12.5px] text-[var(--dim)]">{meta}</p>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Mais opções de ${title}`}
            className="-mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/70 outline-hidden hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[var(--ba)]"
          >
            <MoreVertical className="h-[18px] w-[18px]" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52 border-[var(--line)] bg-[var(--surface-2)] text-white">
            <DropdownMenuItem onSelect={() => void navigate({ to: "/anime/$id", params: { id: animeId } })}>
              <Info className="h-4 w-4" /> Ver detalhes
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => (loggedIn ? update((l) => toggleFavorite(l, ref)) : needLogin())}>
              <Heart className={`h-4 w-4 ${fav ? "fill-current text-red-400" : ""}`} /> {fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => (loggedIn ? update((l) => toggleCompleted(l, ref)) : needLogin())}>
              <Check className={`h-4 w-4 ${done ? "text-emerald-400" : ""}`} /> {done ? "Desmarcar completo" : "Marcar como completo"}
            </DropdownMenuItem>
            {extra.length > 0 && <DropdownMenuSeparator className="bg-[var(--line)]" />}
            {extra.map((e) => (
              <DropdownMenuItem key={e.label} onSelect={e.onSelect}>
                <X className="h-4 w-4" /> {e.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}

/** Card de uma obra do catálogo. */
export function PosterCard({ item, eager = false }: { item: AnimeItem; eager?: boolean }) {
  const meta = audioShort(item.audio) || yearOf(item.published_at);
  return <MediaCard animeId={item.id} title={titleOf(item.titles)} image={item.poster_src ?? ""} meta={meta} eager={eager} />;
}

/** Card de algo salvo na lista (favoritos, completos). */
export function SavedCard({ item, meta = "", extra }: { item: Ref; meta?: string; extra?: CardProps["extra"] }) {
  return <MediaCard animeId={idOf(item.path)} title={item.title} image={item.image} meta={meta} {...(extra ? { extra } : {})} />;
}

export const GRID = "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

export function PosterGrid({ items }: { items: AnimeItem[] }) {
  if (items.length === 0) return <p className="py-16 text-center text-[var(--dim)]">Nenhum resultado encontrado.</p>;
  return (
    <div className={GRID}>
      {items.map((it, i) => (
        <PosterCard key={`${it.id}-${i}`} item={it} eager={i < 6} />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div>
      <div className="aspect-[2/3] animate-pulse rounded-md bg-white/5" />
      <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-white/5" />
      <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-white/5" />
    </div>
  );
}

export function GridSkeleton({ n = 12 }: { n?: number }) {
  return (
    <div className={GRID}>
      {Array.from({ length: n }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
