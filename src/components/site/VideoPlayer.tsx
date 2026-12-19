import { useCallback, useEffect, useRef, useState } from "react";
import type HlsType from "hls.js";
import * as SliderPrimitive from "@radix-ui/react-slider";
import {
  ArrowLeft,
  Captions,
  Check,
  Flag,
  Gauge,
  ListVideo,
  LockOpen,
  Maximize,
  Minimize,
  Pause,
  Play,
  Proportions,
  Settings,
  SkipForward,
  StepForward,
  Sun,
} from "lucide-react";
import { PLAY_STORE, type Intro, type VideoSource } from "@/lib/api";
import {
  Action,
  BLUE,
  EpisodesPanel,
  IconBtn,
  INACTIVE,
  LanguagePanel,
  LockedOverlay,
  NextEpisodeCard,
  pad,
  RatingButtons,
  SpeedPanel,
  speedLabel,
  TenIcon,
} from "./PlayerParts";

export type PlayerEpisode = { id: string; season: number; number: number; title: string; watched: boolean };

type Props = {
  /** Fontes em ordem de preferência (uma qualidade cada); se uma falhar, o player tenta a próxima. */
  sources: VideoSource[];
  startAt?: number;
  /** T1:E1 "Episódio 01" */
  title: string;
  /** Nome do anime. */
  subtitle: string;
  season: number;
  number: number;
  /** Filme: sem temporada, sem lista de episódios e sem "próximo episódio". */
  movie?: boolean;
  episodes: PlayerEpisode[];
  currentId: string;
  languages: string[];
  language: string;
  intro: Intro | null;
  rating: number | null;
  hasNext: boolean;
  onBack: () => void;
  onNext: () => void;
  onPickEpisode: (id: string) => void;
  onLanguage: (label: string, positionSec: number) => void;
  onRate: (value: number) => void;
  onReport: (reason?: string) => void;
  onProgress?: (positionMs: number, durationMs: number) => void;
};

type Panel = "none" | "speed" | "episodes" | "language";

// Velocidade e brilho valem para os próximos episódios enquanto a página estiver aberta (como no app).
const session = { speed: 1, brightness: 0.67 };

// Arquivo de vídeo comum (não HLS): toca direto no <video>, sem hls.js (ex.: MP4/WebM do pCloud).
const isMp4 = (url: string) => /\.(mp4|m4v|webm|mov|mkv)(\?|$)/i.test(url);

function fmtShort(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** Player no layout do app Better Anime: controles por cima do vídeo, barra azul, ações embaixo e painéis. */
export function VideoPlayer(props: Props) {
  const { sources, startAt = 0, intro, hasNext, onNext } = props;
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const progressCb = useRef(props.onProgress);
  const pointer = useRef("mouse");
  const tapTimer = useRef<number | undefined>(undefined);
  const lastTap = useRef(0);

  const [attempt, setAttempt] = useState(0);
  // Fonte (qualidade) tocando agora; trocada pelo menu de qualidade ou sozinha quando uma falha.
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(false);
  const startRef = useRef(startAt);
  const lastTime = useRef(0);
  const pending = useRef<number | null>(null);
  const src = sources[index]?.url ?? "";
  const canFallBack = !picked && index < sources.length - 1;
  const [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [seekPos, setSeekPos] = useState(0);
  const [controls, setControls] = useState(true);
  const [touch, setTouch] = useState(0);
  const [panel, setPanel] = useState<Panel>("none");
  const [qualityOpen, setQualityOpen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lockHint, setLockHint] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [speed, setSpeed] = useState(session.speed);
  const [brightness, setBrightness] = useState(session.brightness);
  const [flash, setFlash] = useState({ side: 0, secs: 0, key: 0 });
  const [autoNextCancelled, setAutoNextCancelled] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [wide, setWide] = useState(true);

  const bump = () => setTouch((t) => t + 1);
  const hasMedia = !error && !loading;
  const landscape = !compact;
  const k = landscape ? 1.35 : 1;

  useEffect(() => {
    progressCb.current = props.onProgress;
  }, [props.onProgress]);

  // Carrega o vídeo (HLS nativo quando o navegador aceita; senão hls.js).
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    setLoading(true);
    setError(null);
    setUnsupported(false);
    let hls: HlsType | null = null;
    let cancelled = false;
    // Retomar: posição da troca de qualidade, do erro anterior ou a salva no histórico.
    const resumeAt = pending.current ?? (attempt > 0 ? lastTime.current : startRef.current);
    pending.current = null;
    const seek = () => {
      if (resumeAt > 1 && el.duration && resumeAt < el.duration - 10) el.currentTime = resumeAt;
      el.defaultPlaybackRate = session.speed;
      el.playbackRate = session.speed;
    };
    el.addEventListener("loadedmetadata", seek, { once: true });
    const fail = () => {
      if (cancelled) return;
      // Fonte com problema: tenta a próxima qualidade sem mostrar erro.
      if (canFallBack) {
        cancelled = true;
        pending.current = lastTime.current || resumeAt;
        setIndex((i) => i + 1);
        return;
      }
      setError("Nenhuma qualidade deste vídeo abriu no seu navegador.");
      setLoading(false);
    };
    el.addEventListener("error", fail);

    const start = async () => {
      if (isMp4(src) || el.canPlayType("application/vnd.apple.mpegurl")) {
        el.src = src;
        await el.play().catch(() => undefined);
        return;
      }
      const { default: Hls } = await import("hls.js");
      if (cancelled) return;
      if (!Hls.isSupported()) {
        setUnsupported(true);
        fail();
        return;
      }
      hls = new Hls({ enableWorker: true, maxBufferLength: 30 });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal) return;
        setUnsupported(true);
        fail();
      });
      hls.loadSource(src);
      hls.attachMedia(el);
      await el.play().catch(() => undefined);
    };
    start().catch(fail);

    return () => {
      cancelled = true;
      el.removeEventListener("loadedmetadata", seek);
      el.removeEventListener("error", fail);
      hls?.destroy();
      el.removeAttribute("src");
      el.load();
    };
  }, [src, attempt, canFallBack]);

  // Estado do vídeo e progresso salvo a cada 15 s (e ao pausar/terminar).
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let last = 0;
    const report = (force: boolean) => {
      const now = Date.now();
      if (!force && now - last < 15000) return;
      last = now;
      if (el.duration > 0) progressCb.current?.(Math.round(el.currentTime * 1000), Math.round(el.duration * 1000));
    };
    const on: [string, () => void][] = [
      ["timeupdate", () => { setPosition(el.currentTime); if (el.currentTime > 0) lastTime.current = el.currentTime; report(false); }],
      ["durationchange", () => setDuration(Number.isFinite(el.duration) ? el.duration : 0)],
      ["play", () => { setPlaying(true); setEnded(false); }],
      ["pause", () => { setPlaying(false); setControls(true); report(true); }],
      ["waiting", () => setBuffering(true)],
      ["playing", () => { setBuffering(false); setLoading(false); }],
      ["canplay", () => { setBuffering(false); setLoading(false); }],
      ["ended", () => { setPlaying(false); setEnded(true); setControls(true); report(true); }],
    ];
    for (const [name, fn] of on) el.addEventListener(name, fn);
    return () => {
      report(true);
      for (const [name, fn] of on) el.removeEventListener(name, fn);
    };
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    session.speed = speed;
    el.defaultPlaybackRate = speed;
    el.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    session.brightness = brightness;
  }, [brightness]);

  // Controles somem sozinhos depois de 3,5 s tocando (como no app).
  useEffect(() => {
    if (!controls || !playing || seeking || qualityOpen || panel !== "none") return;
    const t = window.setTimeout(() => setControls(false), 3500);
    return () => window.clearTimeout(t);
  }, [controls, playing, touch, seeking, qualityOpen, panel]);

  useEffect(() => {
    if (!flash.side) return;
    const t = window.setTimeout(() => setFlash((f) => ({ ...f, side: 0, secs: 0 })), 700);
    return () => window.clearTimeout(t);
  }, [flash.key, flash.side]);

  // Largura do player: estreito (celular em pé) usa os controles compactos do app; nomes das ações só se couberem.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setCompact(el.clientWidth < 640);
      setWide(el.clientWidth >= 860);
    });
    ro.observe(el);
    const fs = () => setFullscreen(document.fullscreenElement === el);
    document.addEventListener("fullscreenchange", fs);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      setControls(true);
      setTouch((t) => t + 1);
    };
    el.addEventListener("pointermove", move);
    return () => {
      ro.disconnect();
      document.removeEventListener("fullscreenchange", fs);
      el.removeEventListener("pointermove", move);
    };
  }, []);

  const seekTo = useCallback(
    (sec: number) => {
      const el = video.current;
      if (!el || !duration) return;
      el.currentTime = Math.min(Math.max(0, sec), duration);
      setPosition(el.currentTime);
    },
    [duration],
  );

  const togglePlay = useCallback(() => {
    const el = video.current;
    if (!el) return;
    if (error) {
      setAttempt((a) => a + 1);
      return;
    }
    if (el.paused || el.ended) void el.play().catch(() => undefined);
    else el.pause();
  }, [error]);

  const toggleFullscreen = useCallback(() => {
    const el = box.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else {
      try {
        void el.requestFullscreen().catch(() => undefined);
      } catch {
        // iPhone: o Safari só deixa o próprio vídeo em tela cheia.
      }
    }
  }, []);

  // Atalhos de teclado: espaço/K tocar, setas ±10 s, F tela cheia.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      if (locked) return;
      const el = video.current;
      if (!el) return;
      if (e.key === " " || e.key === "k" || e.key === "K") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        seekTo(el.currentTime + (e.key === "ArrowLeft" ? -10 : 10));
      } else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else return;
      setControls(true);
      setTouch((n) => n + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, togglePlay, seekTo, toggleFullscreen]);

  // Toque: mostra/esconde controles (no mouse, toca/pausa). Toque duplo: -10 s (esquerda) ou +10 s (direita).
  const onSurface = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (locked) {
      setLockHint((h) => h + 1);
      return;
    }
    if (panel !== "none" || qualityOpen) {
      setPanel("none");
      setQualityOpen(false);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const side = e.clientX - rect.left < rect.width / 2 ? -1 : 1;
    const now = Date.now();
    if (now - lastTap.current < 300 && hasMedia && duration > 0) {
      window.clearTimeout(tapTimer.current);
      lastTap.current = 0;
      setFlash((f) => ({ side, secs: f.side === side ? f.secs + 10 : 10, key: f.key + 1 }));
      seekTo((video.current?.currentTime ?? 0) + side * 10);
      bump();
      return;
    }
    lastTap.current = now;
    const viaTouch = pointer.current !== "mouse";
    window.clearTimeout(tapTimer.current);
    tapTimer.current = window.setTimeout(() => {
      if (viaTouch) setControls((c) => !c);
      else {
        togglePlay();
        setControls(true);
      }
      bump();
    }, 250);
  };

  const shown = seeking ? seekPos : position;
  const inIntro = !!intro && hasMedia && position >= intro.start && position < intro.end - 0.8;
  const showNext = ended && hasNext && !autoNextCancelled && !locked;
  const white = "#FFFFFF";
  const media = hasMedia ? white : INACTIVE;

  const openPanel = (p: Panel) => {
    setPanel(p);
    setQualityOpen(false);
    bump();
  };

  const report = (reason?: string) => {
    video.current?.pause();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    props.onReport(reason);
  };

  return (
    <div
      ref={box}
      className={`relative w-full select-none overflow-hidden bg-black ${fullscreen ? "h-full" : "aspect-video"} ${controls || !playing ? "" : "cursor-none"}`}
    >
      <video
        ref={video}
        playsInline
        className="h-full w-full object-contain transition-transform"
        style={{ filter: `brightness(${(0.25 + brightness * 1.125).toFixed(2)})`, transform: zoomed ? "scale(1.2)" : undefined }}
      />

      {/* Camada de toque sobre o vídeo. */}
      <button
        type="button"
        aria-label={playing ? "Pausar ou mostrar controles" : "Tocar ou mostrar controles"}
        className="absolute inset-0 h-full w-full cursor-[inherit] outline-hidden"
        onPointerDown={(e) => {
          pointer.current = e.pointerType;
        }}
        onClick={onSurface}
      />

      {flash.side !== 0 && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 flex h-full w-[32%] items-center justify-center bg-white/20 ${flash.side < 0 ? "left-0 rounded-r-[50%]" : "right-0 rounded-l-[50%]"}`}
        >
          <div className="flex flex-col items-center text-white">
            <TenIcon back={flash.side < 0} size={30} color={white} />
            <span className="text-[13px] font-bold">{flash.side < 0 ? "-" : "+"}{flash.secs}s</span>
          </div>
        </div>
      )}

      {controls && !locked && panel === "none" && (
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.69)_0%,rgba(0,0,0,0.33)_33%,rgba(0,0,0,0.33)_66%,rgba(0,0,0,0.75)_100%)]">
          {/* Topo: voltar + título | avaliar | reportar, qualidade, travar */}
          <div className={`pointer-events-auto absolute inset-x-0 top-0 flex items-center ${landscape ? "pl-1 pr-[18px] pt-2.5" : "pl-1 pr-1.5 pt-1"}`}>
            <IconBtn label={fullscreen ? "Sair da tela cheia" : "Voltar"} onClick={() => (fullscreen ? toggleFullscreen() : props.onBack())}>
              <ArrowLeft size={26} color={white} />
            </IconBtn>
            <div className="min-w-0 flex-1">
              <p className={`truncate font-bold text-white ${landscape ? "text-[17px]" : "text-[13px]"}`}>{props.title}</p>
              {landscape && <p className="truncate text-xs text-[#B9BBC6]">{props.subtitle}</p>}
            </div>
            {landscape && (
              <>
                <RatingButtons rating={props.rating} onRate={(v) => { props.onRate(v); bump(); }} size={44} />
                <span className="w-[4%]" />
              </>
            )}
            <IconBtn label="Reportar problema" onClick={() => report()}>
              <Flag size={24} color={white} />
            </IconBtn>
            <div className="relative">
              <IconBtn label="Qualidade do vídeo" disabled={!hasMedia || sources.length < 2} onClick={() => { setQualityOpen((o) => !o); bump(); }}>
                <Settings size={23} color={hasMedia && sources.length > 1 ? white : INACTIVE} />
              </IconBtn>
              {qualityOpen && (
                <div className="absolute right-0 top-11 z-10 min-w-56 rounded-md bg-[#1E1E26] py-1 text-sm text-white shadow-lg">
                  <p className="px-4 py-2 font-bold text-[#B9BBC6]">Qualidade</p>
                  {sources.map((q, i) =>
                    q.label === "Automático" && sources.length > 1 ? null : (
                      <button
                        key={q.url}
                        type="button"
                        onClick={() => {
                          setQualityOpen(false);
                          bump();
                          if (i === index) return;
                          pending.current = video.current?.currentTime ?? lastTime.current;
                          setPicked(true);
                          setIndex(i);
                        }}
                        className="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left hover:bg-white/10"
                      >
                        {q.label}
                        {i === index && <Check size={18} />}
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
            <IconBtn label="Travar tela" onClick={() => { setLocked(true); setControls(false); setLockHint((h) => h + 1); }}>
              <LockOpen size={23} color={white} />
            </IconBtn>
          </div>

          {/* Brilho (esquerda) */}
          <div className={`pointer-events-auto absolute top-1/2 flex -translate-y-1/2 flex-col items-center ${landscape ? "left-[26px]" : "left-1.5 -mt-[13px]"}`}>
            <Sun size={20} color={white} aria-hidden="true" />
            <SliderPrimitive.Root
              orientation="vertical"
              min={0}
              max={1}
              step={0.01}
              value={[brightness]}
              onValueChange={([v]) => { if (v !== undefined) setBrightness(v); bump(); }}
              aria-label="Brilho"
              className={`relative mt-2 flex w-9 touch-none flex-col items-center ${landscape ? "h-[120px]" : "h-[54px]"}`}
            >
              <SliderPrimitive.Track className="relative w-1 grow overflow-hidden rounded-sm bg-white/35">
                <SliderPrimitive.Range className="absolute w-full bg-white" />
              </SliderPrimitive.Track>
              <SliderPrimitive.Thumb className="block h-3 w-3 rounded-full bg-white outline-hidden" />
            </SliderPrimitive.Root>
          </div>

          {/* Centro: -10 | play | +10 */}
          <div className="pointer-events-auto absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center" style={{ gap: landscape ? 96 : 30 }}>
            <IconBtn label="Voltar 10 segundos" size={44 * k} disabled={!hasMedia || !duration} onClick={() => { seekTo(position - 10); bump(); }}>
              <TenIcon back size={32 * k} color={media} />
            </IconBtn>
            <IconBtn label={playing ? "Pausar" : "Reproduzir"} size={60 * k} disabled={!hasMedia && !error} onClick={() => { togglePlay(); bump(); }}>
              {playing ? <Pause size={50 * k} color={media} fill={media} strokeWidth={0} /> : <Play size={50 * k} color={media} fill={media} strokeWidth={0} />}
            </IconBtn>
            <IconBtn label="Avançar 10 segundos" size={44 * k} disabled={!hasMedia || !duration} onClick={() => { seekTo(position + 10); bump(); }}>
              <TenIcon size={32 * k} color={media} />
            </IconBtn>
          </div>

          {/* Base: barra azul + tempo restante; ações */}
          <div className={`pointer-events-auto absolute inset-x-0 bottom-0 ${landscape ? "px-[22px] pb-2" : "pl-2 pr-1"}`}>
            <div className="flex items-center">
              <SliderPrimitive.Root
                min={0}
                max={Math.max(duration, 1)}
                step={0.1}
                disabled={!hasMedia || !duration}
                value={[Math.min(shown, Math.max(duration, 1))]}
                onValueChange={([v]) => { if (v === undefined) return; setSeeking(true); setSeekPos(v); bump(); }}
                onValueCommit={([v]) => { if (v !== undefined) seekTo(v); setSeeking(false); bump(); }}
                aria-label="Posição do vídeo"
                className={`relative flex flex-1 touch-none items-center ${landscape ? "h-9" : "h-[30px]"} cursor-pointer data-[disabled]:cursor-default`}
              >
                <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-sm bg-white/40">
                  <SliderPrimitive.Range className="absolute h-full" style={{ background: hasMedia ? BLUE : INACTIVE }} />
                </SliderPrimitive.Track>
                <SliderPrimitive.Thumb
                  className={`block rounded-full outline-hidden ${landscape ? "h-4 w-4" : "h-3.5 w-3.5"}`}
                  style={{ background: hasMedia ? BLUE : INACTIVE }}
                />
              </SliderPrimitive.Root>
              <span className={`ml-2.5 tabular-nums text-white ${landscape ? "text-[15px]" : "text-xs"}`}>
                {duration <= 0 ? "--:--" : seeking ? fmtShort(seekPos) : fmtShort(duration - position)}
              </span>
              <IconBtn label={fullscreen ? "Sair da tela cheia" : "Tela cheia"} size={landscape ? 40 : 34} onClick={toggleFullscreen}>
                {fullscreen ? <Minimize size={landscape ? 24 : 22} color={white} /> : <Maximize size={landscape ? 24 : 22} color={white} />}
              </IconBtn>
            </div>
            <div className="flex items-center justify-between pb-0.5">
              <Action icon={<Gauge />} label={`Velocidade (${speedLabel(speed)})`} short={speedLabel(speed)} landscape={landscape} wide={wide} onClick={() => openPanel("speed")} />
              {!props.movie && <Action icon={<ListVideo />} label="Episódios" landscape={landscape} wide={wide} onClick={() => openPanel("episodes")} />}
              <Action icon={<Captions />} label="Idioma e legendas" landscape={landscape} wide={wide} onClick={() => openPanel("language")} />
              <Action icon={<Proportions />} label="Ajustar tela" landscape={landscape} wide={wide} disabled={!hasMedia} onClick={() => { setZoomed((z) => !z); bump(); }} />
              {!props.movie && <Action icon={<StepForward />} label="Próx. ep." landscape={landscape} wide={wide} disabled={!hasNext} onClick={onNext} />}
            </div>
          </div>
        </div>
      )}

      {/* Painéis por cima do vídeo: velocidade, episódios, idioma. */}
      {panel === "speed" && (
        <SpeedPanel current={speed} landscape={landscape} onPick={(v) => { setSpeed(v); setPanel("none"); bump(); }} />
      )}
      {panel === "episodes" && !props.movie && (
        <EpisodesPanel
          episodes={props.episodes}
          season={props.season}
          currentId={props.currentId}
          landscape={landscape}
          onClose={() => setPanel("none")}
          onPick={(id) => { setPanel("none"); if (id !== props.currentId) props.onPickEpisode(id); }}
        />
      )}
      {panel === "language" && (
        <LanguagePanel
          languages={props.languages}
          current={props.language}
          onClose={() => setPanel("none")}
          onPick={(lang) => { setPanel("none"); if (lang !== props.language) props.onLanguage(lang, video.current?.currentTime ?? 0); }}
        />
      )}

      {/* Tela travada: só o cadeado responde. */}
      {locked && (
        <LockedOverlay key={lockHint} onUnlock={() => { setLocked(false); setControls(true); bump(); }} />
      )}

      {/* "Pular abertura": aparece sozinho durante a abertura. */}
      {inIntro && intro && !seeking && panel === "none" && !locked && (
        <button
          type="button"
          onClick={() => { seekTo(intro.end); bump(); }}
          className={`absolute flex items-center rounded-md bg-white/90 px-3.5 py-[9px] text-sm font-bold text-[#111118] transition-[bottom] ${
            landscape ? `right-10 ${controls ? "bottom-[100px]" : "bottom-10"}` : `right-3 ${controls ? "bottom-[62px]" : "bottom-3"}`
          }`}
        >
          <SkipForward size={20} className="mr-1.5" fill="#111118" />
          Pular abertura
        </button>
      )}

      {showNext && !props.movie && (
        <NextEpisodeCard
          landscape={landscape}
          onPlay={onNext}
          onCancel={() => { setAutoNextCancelled(true); setControls(true); }}
        />
      )}

      {(loading || buffering || error) && (
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[5px] rounded-lg bg-[#111118]/90 px-3 py-2 text-center">
          {!error ? (
            <>
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#9AAAF0] border-t-transparent" aria-hidden="true" />
              <span className="text-xs text-white">Carregando vídeo…</span>
            </>
          ) : (
            <>
              <span className="text-xs text-white">Não foi possível reproduzir o vídeo.</span>
              <span className="max-w-64 text-[10px] text-[#B8B8C0]">{error}</span>
              <span className="text-[10px] text-[#B8B8C0]">{props.movie ? "Filme" : `T${props.season} • EP ${props.number}`} • {props.language}</span>
              <span className="flex gap-4">
                <button
                  type="button"
                  onClick={() => {
                    pending.current = lastTime.current || null;
                    setPicked(false);
                    setIndex(0);
                    setAttempt((a) => a + 1);
                  }}
                  className="text-xs text-[#9AAAF0]"
                >
                  Tentar novamente
                </button>
                <button type="button" onClick={() => report("nao_carrega")} className="text-xs text-[#FF9AA6]">Reportar</button>
              </span>
              {unsupported && (
                <a href={PLAY_STORE} target="_blank" rel="noreferrer" className="mt-1 rounded-md px-3 py-1.5 text-xs font-bold text-white" style={{ background: BLUE }}>
                  Assistir no app
                </a>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export { RatingRow } from "./PlayerParts";
