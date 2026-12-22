import { User } from "lucide-react";
import { useEffect, useState } from "react";

// Foto redonda do perfil. Sem foto (ou se o link falhar): ícone de pessoa, nunca um texto de erro.
export function ProfileAvatar({ url, size, ring = 3, ringColor = "#fff", className = "" }: { url: string; size: number; ring?: number; ringColor?: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  const ok = url.startsWith("https://") && !broken;
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1c1c26] ${className}`}
      style={{ width: size, height: size, boxShadow: ring ? `0 0 0 ${ring}px ${ringColor}` : undefined }}
    >
      {ok ? (
        <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-cover" />
      ) : (
        <User className="text-[#6e6e78]" style={{ width: size * 0.55, height: size * 0.55 }} />
      )}
    </span>
  );
}
