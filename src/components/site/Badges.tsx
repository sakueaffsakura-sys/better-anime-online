export function Badge({ children, tone = "dark" }: { children: string; tone?: "dark" | "red" }) {
  return (
    <span
      className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none ${
        tone === "red" ? "bg-destructive text-destructive-foreground" : "bg-badge text-foreground"
      }`}
    >
      {children}
    </span>
  );
}

export function AudioBadges({ audio }: { audio?: string | null | undefined }) {
  const a = (audio ?? "").toLowerCase();
  return (
    <>
      {(a.includes("leg") || a.includes("sub") || !a) && <Badge>LEG</Badge>}
      {a.includes("dub") && <Badge>DUB</Badge>}
    </>
  );
}

export const isFinal = (status?: string | null) => {
  const s = (status ?? "").toLowerCase();
  return s.includes("complet") || s.includes("final") || s.includes("finished");
};
