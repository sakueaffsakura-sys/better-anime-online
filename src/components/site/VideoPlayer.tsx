import { useEffect, useRef, useState } from "react";
import type HlsType from "hls.js";
import { PLAY_STORE } from "@/lib/api";

type Props = {
  src: string;
  startAt?: number;
  onProgress?: (positionMs: number, durationMs: number) => void;
  onEnded?: () => void;
};

const isMp4 = (url: string) => /\.mp4(\?|$)/i.test(url);

// Toca HLS com hls.js (os links do catálogo são HLS mesmo terminando em .jpg) ou nativo.
export function VideoPlayer({ src, startAt = 0, onProgress, onEnded }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef(onProgress);
  const ended = useRef(onEnded);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    progress.current = onProgress;
    ended.current = onEnded;
  }, [onProgress, onEnded]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    setFailed(false);
    let hls: HlsType | null = null;
    let cancelled = false;
    const seek = () => {
      if (startAt > 5 && el.duration && startAt < el.duration - 10) el.currentTime = startAt;
    };
    el.addEventListener("loadedmetadata", seek, { once: true });
    const fail = () => setFailed(true);
    el.addEventListener("error", fail);

    const start = async () => {
      if (isMp4(src) || el.canPlayType("application/vnd.apple.mpegurl")) {
        el.src = src;
        return;
      }
      const { default: Hls } = await import("hls.js");
      if (cancelled) return;
      if (!Hls.isSupported()) {
        setFailed(true);
        return;
      }
      hls = new Hls({ enableWorker: true, maxBufferLength: 30 });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setFailed(true);
      });
      hls.loadSource(src);
      hls.attachMedia(el);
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
  }, [src, startAt]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let last = 0;
    const report = (force: boolean) => {
      const now = Date.now();
      if (!force && now - last < 15000) return;
      last = now;
      if (el.duration > 0) progress.current?.(Math.round(el.currentTime * 1000), Math.round(el.duration * 1000));
    };
    const onTime = () => report(false);
    const onPause = () => report(true);
    const onEnd = () => {
      report(true);
      ended.current?.();
    };
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnd);
    return () => {
      report(true);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onEnd);
    };
  }, []);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-md bg-black">
      <video ref={video} controls playsInline autoPlay className="h-full w-full" />
      {failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/85 p-6 text-center">
          <p className="text-lg font-semibold">Não foi possível reproduzir no navegador</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Tente o outro idioma, recarregue a página ou assista pelo app Better Anime.
          </p>
          <a
            href={PLAY_STORE}
            target="_blank"
            rel="noreferrer"
            className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
          >
            Assistir no app
          </a>
        </div>
      )}
    </div>
  );
}
