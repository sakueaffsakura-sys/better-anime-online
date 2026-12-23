import type HlsType from "hls.js";
import { Maximize, Minimize, Pause, Play, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoSource } from "@/lib/api";
import { expectedPosition, type Room, type RoomPatch } from "@/lib/rooms";

// Player da sala. O dono controla (tocar, pausar, pular); quem entrou acompanha o dono sozinho:
// o vídeo pula para o ponto certo quando fica mais de 2 s fora e pausa quando o dono sai da sala.

const isFile = (url: string) => /\.(mp4|m4v|webm|mov|mkv)(\?|$)/i.test(url);
const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (sec: number) => {
  const s = Math.max(0, Math.floor(sec || 0));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};

type Props = {
  sources: VideoSource[];
  room: Pick<Room, "playing" | "position" | "state_at" | "owner_seen_at">;
  controller: boolean;
  ownerHere: boolean;
  ownerName: string;
  /** Diferença entre a hora do servidor e a deste aparelho (ms). */
  clockOffset: number;
  poster: string;
  onControl: (patch: RoomPatch) => void;
  onStatus: (s: { playing: boolean; synced: boolean }) => void;
  /** Ponto atual do vídeo (segundos), lido pela sala ao sair. */
  timeRef: { current: number };
  /** Progresso para o "Continuar assistindo" de quem assiste (a cada 15 s e ao pausar). */
  onProgress: (positionMs: number, durationMs: number) => void;
};

export function RoomPlayer({ sources, room, controller, ownerHere, ownerName, clockOffset, poster, onControl, onStatus, timeRef, onProgress }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [mutedVol, setMutedVol] = useState(false);
  const [needTap, setNeedTap] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [synced, setSynced] = useState(true);
  // Mudanças feitas pelo próprio player (para não reenviar ao banco como se fossem do dono).
  const quiet = useRef(0);
  const control = useRef(onControl);
  const status = useRef(onStatus);
  const progress = useRef(onProgress);
  const times = useRef(timeRef);
  const stateRef = useRef(room);
  const offsetRef = useRef(clockOffset);
  const src = sources[index]?.url ?? "";

  useEffect(() => {
    control.current = onControl;
    status.current = onStatus;
    progress.current = onProgress;
    times.current = timeRef;
    stateRef.current = room;
    offsetRef.current = clockOffset;
  });

  // Carrega o vídeo (HLS nativo, hls.js ou arquivo comum); se a qualidade falhar, tenta a próxima.
  useEffect(() => {
    const el = video.current;
    if (!el || !src) return;
    setReady(false);
    setError("");
    let hls: HlsType | null = null;
    let cancelled = false;
    const fail = () => {
      if (cancelled) return;
      cancelled = true;
      if (index < sources.length - 1) setIndex((i) => i + 1);
      else setError("Não foi possível abrir este vídeo no seu navegador.");
    };
    const onMeta = () => setReady(true);
    el.addEventListener("loadedmetadata", onMeta, { once: true });
    el.addEventListener("error", fail);
    const start = async () => {
      if (isFile(src) || el.canPlayType("application/vnd.apple.mpegurl")) {
        el.src = src;
        return;
      }
      const { default: Hls } = await import("hls.js");
      if (cancelled) return;
      if (!Hls.isSupported()) return fail();
      hls = new Hls({ enableWorker: true, maxBufferLength: 30 });
      hls.on(Hls.Events.ERROR, (_e, data) => data.fatal && fail());
      hls.loadSource(src);
      hls.attachMedia(el);
    };
    start().catch(fail);
    return () => {
      cancelled = true;
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("error", fail);
      hls?.destroy();
      el.removeAttribute("src");
      el.load();
    };
  }, [src, index, sources.length]);

  const play = useCallback(async () => {
    const el = video.current;
    if (!el) return false;
    try {
      await el.play();
      setNeedTap(false);
      return true;
    } catch {
      setNeedTap(true);
      return false;
    }
  }, []);

  const seekQuiet = (el: HTMLVideoElement, to: number) => {
    quiet.current = Date.now();
    el.currentTime = Math.min(Math.max(0, to), Math.max(0, (el.duration || to + 1) - 0.5));
  };

  // Acompanhar a sala (quem não é dono): ponto certo, tocar/pausar como o dono.
  const follow = useCallback(() => {
    const el = video.current;
    if (!el || !ready || controller) return;
    const r = stateRef.current;
    const target = expectedPosition(r, Date.now() + offsetRef.current);
    if (!ownerHere) {
      if (!el.paused) {
        quiet.current = Date.now();
        el.pause();
      }
      return;
    }
    const off = Math.abs(el.currentTime - target) > 2;
    if (off) seekQuiet(el, target);
    setSynced(!off || !r.playing);
    if (r.playing && el.paused) void play();
    if (!r.playing && !el.paused) {
      quiet.current = Date.now();
      el.pause();
    }
  }, [ready, controller, ownerHere, play]);

  useEffect(() => {
    follow();
  }, [follow, room.playing, room.position, room.state_at]);
  useEffect(() => {
    if (controller) return;
    const t = window.setInterval(follow, 4000);
    return () => window.clearInterval(t);
  }, [follow, controller]);

  // Dono ao abrir: vai para onde a sala parou; se o navegador não deixar tocar sozinho, a sala pausa ali.
  useEffect(() => {
    const el = video.current;
    if (!el || !ready || !controller) return;
    const r = stateRef.current;
    seekQuiet(el, expectedPosition(r, Date.now() + offsetRef.current));
    if (r.playing) {
      void play().then((ok) => {
        if (!ok) control.current({ playing: false, position: el.currentTime });
      });
    }
  }, [ready, controller, play]);

  // Dono: cada tocar, pausar e pular vai para a sala; a cada 20 s tocando, corrige o ponto.
  useEffect(() => {
    const el = video.current;
    if (!el || !controller) return;
    const recent = () => Date.now() - quiet.current < 600;
    const onPlay = () => !recent() && control.current({ playing: true, position: el.currentTime });
    const onPause = () => !recent() && !el.ended && control.current({ playing: false, position: el.currentTime });
    const onSeeked = () => !recent() && control.current({ playing: !el.paused, position: el.currentTime });
    const onEnded = () => control.current({ playing: false, position: el.currentTime });
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("seeked", onSeeked);
    el.addEventListener("ended", onEnded);
    const t = window.setInterval(() => {
      if (!el.paused && !el.seeking) control.current({ playing: true, position: el.currentTime });
    }, 20_000);
    return () => {
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("seeked", onSeeked);
      el.removeEventListener("ended", onEnded);
      window.clearInterval(t);
    };
  }, [controller]);

  // Estado da tela (tempo, tocando, carregando) e progresso salvo a cada 15 s, ao pausar e ao terminar.
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let last = 0;
    // Último ponto e duração vistos (ao sair da sala o vídeo já foi descarregado).
    let t = 0;
    let d = 0;
    const report = (force: boolean) => {
      const now = Date.now();
      if ((!force && now - last < 15_000) || !(d > 0) || t < 1) return;
      last = now;
      progress.current(Math.round(t * 1000), Math.round(d * 1000));
    };
    const sync = () => {
      setPlaying(!el.paused);
      setTime(el.currentTime);
      setDuration(Number.isFinite(el.duration) ? el.duration : 0);
      if (el.currentTime > 0 && Number.isFinite(el.duration)) {
        t = el.currentTime;
        d = el.duration;
        times.current.current = t;
      }
      report(false);
    };
    const save = () => report(true);
    el.addEventListener("pause", save);
    el.addEventListener("ended", save);
    const wait = () => setBuffering(true);
    const go = () => setBuffering(false);
    const events = ["timeupdate", "play", "pause", "durationchange", "loadedmetadata"] as const;
    for (const e of events) el.addEventListener(e, sync);
    el.addEventListener("waiting", wait);
    el.addEventListener("playing", go);
    el.addEventListener("canplay", go);
    return () => {
      report(true);
      el.removeEventListener("pause", save);
      el.removeEventListener("ended", save);
      for (const e of events) el.removeEventListener(e, sync);
      el.removeEventListener("waiting", wait);
      el.removeEventListener("playing", go);
      el.removeEventListener("canplay", go);
    };
  }, []);

  useEffect(() => {
    status.current({ playing, synced: controller || synced });
  }, [playing, synced, controller]);

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.volume = volume;
    el.muted = mutedVol;
  }, [volume, mutedVol]);

  const toggleFs = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void box.current?.requestFullscreen().catch(() => undefined);
  };

  const togglePlay = () => {
    const el = video.current;
    if (!el || !controller) return;
    if (el.paused) void play();
    else el.pause();
  };

  const waitingOwner = !controller && !ownerHere;

  return (
    <div ref={box} className="relative flex h-full min-h-0 flex-col bg-black">
      <div className="relative min-h-0 flex-1">
        <video
          ref={video}
          poster={poster || undefined}
          playsInline
          preload="auto"
          onClick={togglePlay}
          className={`absolute inset-0 h-full w-full object-contain ${controller ? "cursor-pointer" : ""}`}
        />
        {(!ready || buffering) && !error && !waitingOwner && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="h-11 w-11 animate-spin rounded-full border-4 border-white/20 border-t-white" />
          </div>
        )}
        {error && <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-white/70">{error}</p>}
        {waitingOwner && !error && (
          <div className="absolute inset-x-0 top-1/2 mx-auto flex w-[min(92%,380px)] -translate-y-1/2 items-center gap-3 rounded-2xl bg-[#1d1e26]/90 px-4 py-3 shadow-xl ring-1 ring-white/10 backdrop-blur">
            <Pause className="h-5 w-5 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <p className="font-bold text-white">Dono fora da sala</p>
              <p className="truncate text-[13px] text-white/65">Aguardando {ownerName} voltar para continuar…</p>
            </div>
          </div>
        )}
        {needTap && !waitingOwner && !error && (
          <button type="button" onClick={() => void play().then(() => follow())} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 text-white">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--ba)] shadow-lg"><Play className="ml-1 h-8 w-8" fill="currentColor" /></span>
            <span className="text-[15px] font-semibold">{controller ? "Tocar para todos" : "Entrar na sessão"}</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 bg-[#15161d] px-3 py-2.5 sm:gap-3">
        {controller ? (
          <button type="button" onClick={togglePlay} aria-label={playing ? "Pausar para todos" : "Tocar para todos"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
            {playing ? <Pause className="h-5 w-5" fill="currentColor" /> : <Play className="ml-0.5 h-5 w-5" fill="currentColor" />}
          </button>
        ) : (
          <button type="button" onClick={follow} aria-label="Sincronizar com o dono" title="Sincronizar com o dono" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
            <RefreshCw className="h-[18px] w-[18px]" />
          </button>
        )}
        <button type="button" onClick={() => setMutedVol((m) => !m)} aria-label={mutedVol ? "Ativar som" : "Tirar som"} className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:flex">
          {mutedVol || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={mutedVol ? 0 : volume}
          onChange={(e) => {
            setVolume(Number(e.target.value));
            setMutedVol(false);
          }}
          aria-label="Volume"
          className="hidden w-20 accent-[var(--ba-hover)] md:block"
        />
        <span className="shrink-0 text-[13px] tabular-nums text-white/80">{fmt(time)}</span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={1}
          value={Math.min(time, duration || 1)}
          disabled={!controller || !ready}
          onChange={(e) => {
            const el = video.current;
            if (el) el.currentTime = Number(e.target.value);
          }}
          aria-label={controller ? "Pular para" : "Andamento do episódio (o dono controla)"}
          className="min-w-0 flex-1 accent-[var(--ba-hover)] disabled:opacity-80"
        />
        <span className="shrink-0 text-[13px] tabular-nums text-white/60">{fmt(duration)}</span>
        <button type="button" onClick={toggleFs} aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
          {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}
