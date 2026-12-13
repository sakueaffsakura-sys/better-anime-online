type Tone = "dark" | "red" | "slate";

const TONES: Record<Tone, string> = {
  dark: "bg-black text-white",
  red: "bg-[#dc3545] text-white",
  slate: "bg-[#5a6270] text-white",
};

export function Badge({ children, tone = "dark" }: { children: string; tone?: Tone }) {
  return (
    <span className={`rounded-[3px] px-1.5 py-[3px] text-[10px] font-medium uppercase leading-none ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function AudioBadges({ audio }: { audio?: string | null | undefined }) {
  const a = (audio ?? "").toLowerCase();
  return (
    <>
      {(a.includes("leg") || a.includes("sub") || !a) && <Badge tone="slate">LEG</Badge>}
      {a.includes("dub") && <Badge tone="slate">DUB</Badge>}
    </>
  );
}

export const isFinal = (status?: string | null) => {
  const s = (status ?? "").toLowerCase();
  return s.includes("complet") || s.includes("final") || s.includes("finished");
};
