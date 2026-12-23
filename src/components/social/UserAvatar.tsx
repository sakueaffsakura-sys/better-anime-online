const COLORS = ["#3b64e6", "#e0607e", "#f08a4b", "#35c6c1", "#9b7bf0", "#4caf50", "#d4a72c"];

/** Cor fixa de cada conta (mesma pessoa, mesma cor) para iniciais e fundos dos quadros da sala. */
export function colorOf(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return COLORS[Math.abs(h) % COLORS.length] ?? "#3b64e6";
}

/** Foto da conta (ou a inicial), com a bolinha verde de online quando pedida. */
export function UserAvatar({ id, name, url, size = 40, online, className = "" }: { id: string; name: string; url: string; size?: number; online?: boolean; className?: string }) {
  const dot = Math.max(9, Math.round(size * 0.26));
  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
      {url ? (
        <img src={url} alt="" loading="lazy" className="h-full w-full rounded-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full font-bold text-white" style={{ background: colorOf(id), fontSize: size * 0.42 }}>
          {(name.trim()[0] ?? "?").toUpperCase()}
        </span>
      )}
      {online !== undefined && (
        <span
          aria-label={online ? "Online" : "Offline"}
          className={`absolute bottom-0 right-0 rounded-full border-2 border-[#131219] ${online ? "bg-[#3ecf6e]" : "bg-[#6b6a73]"}`}
          style={{ width: dot, height: dot }}
        />
      )}
    </span>
  );
}
