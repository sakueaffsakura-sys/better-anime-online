import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Flag, Heart, Lock, Play, RotateCcw, RotateCw, ThumbsDown, ThumbsUp, X } from "lucide-react";
import type { PlayerEpisode } from "./VideoPlayer";

// Peças do player no layout do app Better Anime.
export const BLUE = "#2F6BFF";
export const INACTIVE = "#6A6A74";
export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
export const pad = (n: number) => String(n).padStart(2, "0");
export const speedLabel = (v: number) => `${String(v).replace(".", ",")}x`;

export function IconBtn({ label, size = 40, disabled, onClick, children }: { label: string; size?: number; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex shrink-0 items-center justify-center rounded-full hover:bg-white/10 disabled:hover:bg-transparent"
      style={{ width: size, height: size }}
    >
      {children}
    </button>
  );
}

/** Ícone de voltar/avançar 10 s, como o do app. */
export function TenIcon({ back = false, size, color }: { back?: boolean; size: number; color: string }) {
  const Icon = back ? RotateCcw : RotateCw;
  return (
    <span className="relative flex items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
      <Icon size={size} color={color} strokeWidth={2} />
      <span className="absolute pt-[2px] font-bold" style={{ color, fontSize: size * 0.3 }}>10</span>
    </span>
  );
}

export function RatingButtons({ rating, onRate, size }: { rating: number | null; onRate: (v: number) => void; size: number }) {
  const items: [number, string, ReactNode][] = [
    [-1, "Não gostei", <ThumbsDown key="d" size={size * 0.48} color="#fff" fill={rating === -1 ? "#fff" : "none"} />],
    [1, "Gostei", <ThumbsUp key="u" size={size * 0.48} color="#fff" fill={rating === 1 ? "#fff" : "none"} />],
    [2, "Amei", <Heart key="h" size={size * 0.48} color="#fff" fill={rating === 2 ? "#fff" : "none"} />],
  ];
  return (
    <div className="flex gap-3">
      {items.map(([value, label, icon]) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={rating === value}
          title={label}
          onClick={() => onRate(value)}
          className="flex items-center justify-center rounded-full"
          style={{ width: size, height: size, background: rating === value ? BLUE : "rgba(58,58,66,0.55)" }}
        >
          {icon}
        </button>
      ))}
    </div>
  );
}

/** Linha abaixo do vídeo (celular em pé, como no app): avaliar e reportar. */
export function RatingRow({ rating, onRate, onReport }: { rating: number | null; onRate: (v: number) => void; onReport: () => void }) {
  return (
    <div className="flex items-center px-3">
      <RatingButtons rating={rating} onRate={onRate} size={38} />
      <span className="ml-2.5 flex-1 text-[13px] text-[#B9BBC6]">
        {rating === -1 ? "Não gostei" : rating === 1 ? "Gostei" : rating === 2 ? "Amei!" : "Avalie o episódio"}
      </span>
      <button type="button" onClick={onReport} className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[13px] text-[#B9BBC6] hover:bg-white/5">
        <Flag size={18} />
        Reportar
      </button>
    </div>
  );
}

export function Action({ icon, label, short, landscape, wide, disabled, onClick }: { icon: ReactNode; label: string; short?: string; landscape: boolean; wide: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center rounded-md hover:bg-white/10 disabled:hover:bg-transparent ${landscape ? "px-2.5 py-2" : "px-2 py-1"} ${landscape ? "[&_svg]:size-[22px]" : "[&_svg]:size-5"}`}
      style={{ color: disabled ? INACTIVE : "#FFFFFF" }}
    >
      {icon}
      {wide ? <span className="ml-2 whitespace-nowrap text-sm font-medium">{label}</span> : short ? <span className={`ml-1 whitespace-nowrap ${landscape ? "text-sm" : "text-xs"}`}>{short}</span> : null}
    </button>
  );
}

function PanelSurface({ className, children }: { className: string; children: ReactNode }) {
  return <div className={`z-10 rounded-xl bg-[#121219]/95 p-3.5 ${className}`}>{children}</div>;
}

function PanelHeader({ title, onClose }: { title: string; onClose?: () => void }) {
  return (
    <div className="flex items-center">
      <p className="flex-1 text-base font-bold text-white">{title}</p>
      {onClose && (
        <button type="button" aria-label="Fechar" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
          <X size={20} color="#fff" />
        </button>
      )}
    </div>
  );
}

export function LockedOverlay({ onUnlock }: { onUnlock: () => void }) {
  const [hint, setHint] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setHint(false), 2500);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className={`absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center gap-2.5 transition-opacity ${hint ? "opacity-100" : "opacity-0 hover:opacity-100"}`}>
      <button type="button" aria-label="Destravar tela" onClick={onUnlock} className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1A1A22]/80">
        <Lock size={28} color="#fff" />
      </button>
      <span className="rounded bg-black/60 px-2 py-1 text-xs text-white">Tela travada • toque no cadeado para destravar</span>
    </div>
  );
}

/** Fim do episódio: "Próximo episódio em 5s" com Assistir agora / Cancelar. */
export function NextEpisodeCard({ landscape, onPlay, onCancel }: { landscape: boolean; onPlay: () => void; onCancel: () => void }) {
  const [left, setLeft] = useState(5);
  const play = useRef(onPlay);
  useEffect(() => {
    play.current = onPlay;
  }, [onPlay]);
  useEffect(() => {
    if (left <= 0) {
      play.current();
      return;
    }
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);
  return (
    <div className={`absolute max-w-[320px] rounded-[10px] bg-[#121219]/95 ${landscape ? "bottom-10 right-9 p-4" : "bottom-3 right-2.5 p-2.5"}`}>
      <p className={`font-bold text-white ${landscape ? "text-base" : "text-[13px]"}`}>Próximo episódio em {left}s</p>
      <div className={`flex items-center ${landscape ? "mt-3" : "mt-2"}`}>
        <button type="button" onClick={() => play.current()} className="flex items-center rounded-md px-3 py-2 text-[13px] font-bold text-white" style={{ background: BLUE }}>
          <Play size={18} fill="#fff" className="mr-1" />
          Assistir agora
        </button>
        <button type="button" onClick={onCancel} className="ml-2 rounded-md border border-white/40 px-3 py-2 text-[13px] text-[#D0D2DC]">
          Cancelar
        </button>
      </div>
    </div>
  );
}

export function SpeedPanel({ current, landscape, onPick }: { current: number; landscape: boolean; onPick: (v: number) => void }) {
  return (
    <PanelSurface className={`absolute bottom-0 left-1/2 max-w-[560px] -translate-x-1/2 ${landscape ? "mb-6" : "mb-1.5"}`}>
      <PanelHeader title="Velocidade" />
      <div className="mt-2.5 flex overflow-x-auto" style={{ gap: landscape ? 10 : 4 }}>
        {SPEEDS.map((v) => {
          const on = v === current;
          return (
            <button
              key={v}
              type="button"
              onClick={() => onPick(v)}
              className={`flex shrink-0 flex-col items-center rounded-lg py-1.5 hover:bg-white/5 ${landscape ? "px-3" : "px-1.5"}`}
            >
              <span className="h-3 w-3 rounded-full" style={{ background: on ? BLUE : "rgba(255,255,255,0.33)" }} />
              <span className={`mt-1.5 whitespace-nowrap text-[13px] ${on ? "font-bold text-white" : "text-[#B9BBC6]"}`}>
                {v === 1 ? "1x (Normal)" : speedLabel(v)}
              </span>
            </button>
          );
        })}
      </div>
    </PanelSurface>
  );
}

export function EpisodesPanel(props: {
  episodes: PlayerEpisode[];
  season: number;
  currentId: string;
  landscape: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
}) {
  return (
    <PanelSurface className={`absolute flex flex-col ${props.landscape ? "inset-y-3 right-3 w-[360px]" : "inset-1"}`}>
      <PanelHeader title={`Episódios • Temporada ${props.season}`} onClose={props.onClose} />
      <div className="mt-1.5 min-h-0 flex-1 overflow-y-auto">
        {props.episodes
          .filter((ep) => ep.season === props.season)
          .map((ep) => {
            const on = ep.id === props.currentId;
            return (
              <button
                key={ep.id}
                type="button"
                ref={on ? (el) => el?.scrollIntoView({ block: "center" }) : undefined}
                onClick={() => props.onPick(ep.id)}
                className={`flex w-full items-center rounded-lg px-2.5 py-2.5 text-left ${on ? "bg-[#2F6BFF]/25" : "hover:bg-white/5"}`}
              >
                <span className="w-9 text-lg font-bold" style={{ color: on ? BLUE : "#9A9CA8" }}>{pad(ep.number)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-white">Episódio {pad(ep.number)}</span>
                  {ep.title && ep.title !== `Episódio ${ep.number}` && <span className="block truncate text-xs text-[#9A9CA8]">{ep.title}</span>}
                </span>
                {on ? <Play size={20} color={BLUE} fill={BLUE} aria-label="Tocando" /> : ep.watched ? <Check size={18} color="#6FCF7F" aria-label="Assistido" /> : null}
              </button>
            );
          })}
      </div>
    </PanelSurface>
  );
}

export function LanguagePanel({ languages, current, onClose, onPick }: { languages: string[]; current: string; onClose: () => void; onPick: (lang: string) => void }) {
  return (
    <PanelSurface className="absolute left-1/2 top-1/2 w-[min(380px,calc(100%-16px))] min-w-[260px] -translate-x-1/2 -translate-y-1/2">
      <PanelHeader title="Idioma e legendas" onClose={onClose} />
      <p className="mt-1.5 text-[11px] font-bold text-[#9A9CA8]">ÁUDIO</p>
      {languages.map((lang) => {
        const on = lang === current;
        return (
          <button key={lang} type="button" onClick={() => onPick(lang)} className="flex w-full items-center rounded-lg px-1.5 py-2.5 hover:bg-white/5">
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-2" style={{ borderColor: on ? BLUE : "rgba(255,255,255,0.53)" }}>
              {on && <span className="h-[9px] w-[9px] rounded-full" style={{ background: BLUE }} />}
            </span>
            <span className={`ml-3 text-[15px] text-white ${on ? "font-bold" : ""}`}>{lang}</span>
          </button>
        );
      })}
      <p className="mt-1.5 text-xs text-[#9A9CA8]">Legendas: o modo Legendado já traz a legenda em português no vídeo.</p>
    </PanelSurface>
  );
}
