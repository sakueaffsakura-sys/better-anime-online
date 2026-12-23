import { useQuery } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { avatarGalleryQuery } from "@/lib/profiles";
import { ProfileAvatar } from "./ProfileAvatar";

/**
 * "Seleção de avatar": janela com a foto escolhida no topo, Cancelar e Salvar, e as colunas de fotos
 * cadastradas no painel, cada uma numa fileira que desliza para o lado (setas no computador).
 */
export function AvatarPicker({ selected, onPick, onBack }: { selected: string; onPick: (url: string) => void; onBack: () => void }) {
  const gallery = useQuery(avatarGalleryQuery());
  const [chosen, setChosen] = useState(selected);
  const changed = chosen !== selected && chosen !== "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="avatar-title">
      <button type="button" aria-label="Fechar" tabIndex={-1} onClick={onBack} className="absolute inset-0 cursor-default" />
      <div className="relative flex max-h-[92dvh] w-full max-w-[860px] flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#24252c] text-white shadow-2xl sm:rounded-3xl">
        <header className="relative flex items-center gap-4 border-b border-white/10 bg-[#2c2d35] px-5 pb-5 pt-6 sm:gap-7 sm:px-9 sm:pb-7 sm:pt-8">
          <span className="hidden sm:flex"><ProfileAvatar url={chosen} size={132} ring={0} /></span>
          <span className="flex sm:hidden"><ProfileAvatar url={chosen} size={84} ring={0} /></span>
          <div className="min-w-0 flex-1 pr-10 sm:pr-14">
            <h1 id="avatar-title" className="text-[21px] font-bold sm:text-[27px]">Seleção de avatar</h1>
            <p className="mt-1 text-[13px] leading-5 text-white/60 sm:text-[15px]">Escolha seu avatar! Você pode mudá-lo a qualquer momento.</p>
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={onBack} className="h-10 rounded-full border-2 border-[var(--ba-hover)] px-5 text-[14px] font-bold text-[var(--ba-text)] transition hover:bg-[var(--ba-soft)] sm:h-11 sm:px-7">
                Cancelar
              </button>
              <button
                type="button"
                disabled={!changed}
                onClick={() => onPick(chosen)}
                className="h-10 rounded-full bg-[var(--ba)] px-6 text-[14px] font-bold transition hover:bg-[var(--ba-hover)] disabled:bg-white/10 disabled:text-white/45 sm:h-11 sm:px-8"
              >
                Salvar
              </button>
            </div>
          </div>
          <button type="button" onClick={onBack} aria-label="Fechar" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/80 transition hover:bg-white/10 sm:right-6 sm:top-6 sm:h-12 sm:w-12">
            <X className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-2 sm:px-9">
          {gallery.isPending && <p className="py-16 text-center text-white/60">Carregando fotos…</p>}
          {gallery.isError && (
            <div className="py-16 text-center">
              <p className="text-white/60">Não foi possível carregar as fotos.</p>
              <button type="button" onClick={() => void gallery.refetch()} className="mt-3 text-[var(--ba-text)] hover:underline">Tentar de novo</button>
            </div>
          )}
          {gallery.data?.length === 0 && <p className="py-16 text-center text-white/60">Ainda não há fotos de perfil disponíveis.</p>}
          {gallery.data?.map((g) => (
            <AvatarRow key={g.name} name={g.name} urls={g.urls} chosen={chosen} onChoose={setChosen} />
          ))}
        </div>
      </div>
    </div>
  );
}

function AvatarRow({ name, urls, chosen, onChoose }: { name: string; urls: string[]; chosen: string; onChoose: (url: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = () => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [urls.length]);

  const slide = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section className="mt-7">
      <h2 className="mb-3 text-[17px] font-bold sm:text-[20px]">{name}</h2>
      <div className="relative">
        <div ref={ref} onScroll={measure} className="no-scrollbar flex snap-x gap-4 overflow-x-auto px-1 py-2 sm:gap-6">
          {urls.map((url, i) => {
            const on = url === chosen;
            return (
              <button
                key={`${i}:${url}`}
                type="button"
                onClick={() => onChoose(url)}
                aria-pressed={on}
                aria-label={on ? "Foto escolhida" : "Escolher esta foto"}
                className="relative shrink-0 snap-start rounded-full transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ba)]"
              >
                <span className="hidden sm:flex"><ProfileAvatar url={url} size={124} ring={on ? 4 : 0} ringColor="var(--ba-hover)" /></span>
                <span className="flex sm:hidden"><ProfileAvatar url={url} size={82} ring={on ? 3 : 0} ringColor="var(--ba-hover)" /></span>
                {on && (
                  <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#24252c] bg-[var(--ba-hover)] sm:h-9 sm:w-9">
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {!edges.start && (
          <button type="button" onClick={() => slide(-1)} aria-label={`Voltar em ${name}`} className="absolute -left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 transition hover:bg-black/80 sm:flex">
            <ChevronLeft className="h-7 w-7" />
          </button>
        )}
        {!edges.end && (
          <button type="button" onClick={() => slide(1)} aria-label={`Mais fotos de ${name}`} className="absolute -right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 transition hover:bg-black/80 sm:flex">
            <ChevronRight className="h-7 w-7" />
          </button>
        )}
      </div>
    </section>
  );
}
