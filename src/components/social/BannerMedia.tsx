import { Volume2, VolumeX } from "lucide-react";
import { useState } from "react";

export const isVideoBanner = (url: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url);

/**
 * Banner do perfil: imagem, GIF ou vídeo. A altura acompanha o tamanho do banner (até [maxH] px),
 * como no TikTok. Vídeo começa mudo (os navegadores não deixam tocar com som sozinho) e tem o botão de som.
 */
export function BannerMedia({ url, maxH = 380, controls = true, className = "" }: { url: string; maxH?: number; controls?: boolean; className?: string }) {
  const [muted, setMuted] = useState(true);
  if (!url) return <div className={`h-24 w-full bg-[linear-gradient(120deg,var(--ba),#1b1c24)] ${className}`} />;
  if (isVideoBanner(url)) {
    return (
      <div className={`relative w-full ${className}`}>
        <video src={url} autoPlay loop playsInline muted={muted} preload="metadata" className="block h-auto w-full object-cover" style={{ maxHeight: maxH }} />
        {controls && (
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Ligar o som do banner" : "Desligar o som do banner"}
            className="absolute bottom-2 left-2 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/25 hover:bg-black/75"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        )}
      </div>
    );
  }
  return <img src={url} alt="" referrerPolicy="no-referrer" className={`block h-auto w-full object-cover ${className}`} style={{ maxHeight: maxH }} />;
}
