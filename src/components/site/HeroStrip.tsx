import { tmdb } from "@/lib/utils";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Heart, Info, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { animeQuery, titleOf, yearOf, type AnimeItem } from "@/lib/api";
import { animePath, isFavorite, toggleFavorite, useLibrary } from "@/lib/library";
import { audioShort } from "./PosterCard";

const ROTATE_MS = 9000;

// Destaque grande da Home (como em apps de streaming): imagem larga, título, gêneros, sinopse e botões.
// Troca sozinho a cada 9 s (para quando o mouse está em cima ou a aba está escondida).
export function HeroBanner({ items }: { items: AnimeItem[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;
  const go = useCallback((d: number) => setIndex((i) => (i + d + count) % Math.max(1, count)), [count]);
  const box = useRef<HTMLElement>(null);

  // Pausa com o mouse ou o foco do teclado dentro do destaque.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const stop = () => setPaused(true);
    const start = () => setPaused(false);
    const leaveFocus = (e: FocusEvent) => {
      if (!(e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) setPaused(false);
    };
    el.addEventListener("pointerenter", stop);
    el.addEventListener("pointerleave", start);
    el.addEventListener("focusin", stop);
    el.addEventListener("focusout", leaveFocus);
    return () => {
      el.removeEventListener("pointerenter", stop);
      el.removeEventListener("pointerleave", start);
      el.removeEventListener("focusin", stop);
      el.removeEventListener("focusout", leaveFocus);
    };
  }, []);

  useEffect(() => {
    if (paused || count < 2) return;
    const t = window.setInterval(() => {
      if (!document.hidden) go(1);
    }, ROTATE_MS);
    return () => window.clearInterval(t);
  }, [paused, count, go]);

  const item = items[index];
  if (!item) return null;
  return (
    <section ref={box} aria-label="Destaques" aria-roledescription="carrossel" className="relative -mt-16 h-[78vh] max-h-[680px] min-h-[460px] overflow-hidden">
      {items.map((it, i) => (
        <Slide key={it.id} item={it} active={i === index} eager={i === 0} />
      ))}
      {count > 1 && (
        <>
          <button type="button" aria-label="Destaque anterior" onClick={() => go(-1)} className="absolute left-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white ring-1 ring-white/20 backdrop-blur hover:bg-[var(--ba)] md:flex">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Próximo destaque" onClick={() => go(1)} className="absolute right-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white ring-1 ring-white/20 backdrop-blur hover:bg-[var(--ba)] md:flex">
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 gap-2 md:left-auto md:right-8 md:translate-x-0">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                aria-label={`Destaque ${i + 1}: ${titleOf(it.titles)}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${i === index ? "w-8 bg-[var(--ba)]" : "w-3 bg-white/40 hover:bg-white/70"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Slide({ item, active, eager }: { item: AnimeItem; active: boolean; eager: boolean }) {
  const navigate = useNavigate();
  const { lib, loggedIn, update } = useLibrary();
  // Sinopse e gêneros que não vieram na Home: busca só para o destaque que está na tela.
  const needDetail = active && (!item.synopsis || !item.genres?.length || !item.backdrop_src);
  const { data } = useQuery({ ...animeQuery(item.id), enabled: needDetail });
  const hero = data?.hero;
  const title = titleOf(item.titles);
  const image = item.backdrop_src ?? hero?.backdrop_src ?? item.poster_src;
  const genres = (item.genres?.length ? item.genres : hero?.genres) ?? [];
  const synopsis = item.synopsis ?? hero?.synopsis;
  const path = animePath(item.id);
  const fav = isFavorite(lib, path);
  const audio = audioShort(item.audio ?? hero?.audio);
  const year = yearOf(item.published_at ?? hero?.published_at);
  const favorite = () => {
    if (!loggedIn) {
      toast.info("Entre na sua conta para salvar na sua lista.");
      void navigate({ to: "/login" });
      return;
    }
    update((l) => toggleFavorite(l, { path, title, image: item.poster_src ?? hero?.poster_src ?? "" }));
  };
  return (
    <div aria-hidden={!active} className={`absolute inset-0 transition-opacity duration-700 ${active ? "z-10 opacity-100" : "pointer-events-none opacity-0"}`}>
      {image && (
        <img
          src={tmdb(image, "w1280")}
          alt=""
          decoding="async"
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          className="absolute inset-0 h-full w-full object-cover object-[50%_20%]"
        />
      )}
      <div className="absolute inset-0 bg-linear-to-r from-[var(--page)] via-[var(--page)]/70 to-transparent" />
      <div className="absolute inset-0 bg-linear-to-t from-[var(--page)] via-transparent to-black/50" />
      <div className="relative mx-auto flex h-full max-w-[1280px] items-end px-4 pb-20 sm:px-6 md:items-center md:pb-0 xl:px-8">
        <div className="max-w-[560px] pt-16">
          <p className="mb-3 flex flex-wrap items-center gap-2 text-[13px] text-white/80">
            {year && <span>{year}</span>}
            {audio && <span className="rounded bg-white/15 px-1.5 py-0.5 text-[11.5px] font-semibold">{audio}</span>}
            {genres.slice(0, 3).map((g) => (
              <span key={g} className="before:mr-2 before:content-['•']">{g}</span>
            ))}
          </p>
          <h2 className="text-[30px] font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-lg sm:text-[42px]">{title}</h2>
          {synopsis && <p className="mt-4 line-clamp-3 text-[15px] leading-6 text-white/80 max-sm:line-clamp-2">{synopsis}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/anime/$id"
              params={{ id: item.id }}
              tabIndex={active ? 0 : -1}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--ba)] px-6 text-[15px] font-semibold text-white shadow-[0_0_30px_var(--ba-glow)] transition hover:bg-[var(--ba-hover)]"
            >
              <Play className="h-4 w-4 fill-current" /> Assistir
            </Link>
            <button
              type="button"
              tabIndex={active ? 0 : -1}
              onClick={favorite}
              aria-pressed={fav}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-5 text-[15px] font-semibold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25"
            >
              <Heart className={`h-4 w-4 ${fav ? "fill-red-400 text-red-400" : ""}`} /> {fav ? "Na sua lista" : "Minha lista"}
            </button>
            <Link
              to="/anime/$id"
              params={{ id: item.id }}
              tabIndex={active ? 0 : -1}
              aria-label={`Detalhes de ${title}`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25"
            >
              <Info className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
