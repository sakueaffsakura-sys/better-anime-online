// Botões redondos de compartilhar no Facebook e no Twitter (classic = os de 40px da página do anime).
const circle = "mr-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:bg-white/20";
const classicCircle = "mr-2.5 flex h-10 w-10 items-center justify-center rounded-[28px] bg-[rgba(204,175,238,0.1)] text-white shadow-[0_0_30px_0_rgba(0,0,0,0.2)] hover:bg-[rgba(204,175,238,0.2)]";

function open(network: "facebook" | "twitter", title: string) {
  const url = encodeURIComponent(window.location.href);
  const target =
    network === "facebook"
      ? `https://www.facebook.com/sharer/sharer.php?u=${url}`
      : `https://twitter.com/intent/tweet?url=${url}&text=${encodeURIComponent(title)}`;
  window.open(target, "_blank", "noopener,noreferrer,width=600,height=500");
}

export function ShareButtons({ title, classic = false }: { title: string; classic?: boolean }) {
  const cls = classic ? classicCircle : circle;
  return (
    <>
      <button onClick={() => open("facebook", title)} aria-label="Compartilhar no Facebook" className={cls}>
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10.3 3.5 10.3 6v2H8v3h2.3v11H14V11h2.6l.4-3Z" />
        </svg>
      </button>
      <button onClick={() => open("twitter", title)} aria-label="Compartilhar no Twitter" className={cls}>
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M22 5.9c-.7.3-1.5.5-2.3.6.8-.5 1.5-1.3 1.8-2.2-.8.5-1.7.8-2.6 1-1.6-1.7-4.4-1.7-6 0-1 1-1.4 2.5-1.1 3.9-3.3-.2-6.4-1.7-8.5-4.3-1.1 1.9-.5 4.3 1.3 5.5-.6 0-1.3-.2-1.8-.5 0 2 1.4 3.7 3.3 4.1-.6.2-1.3.2-1.9.1.5 1.7 2.1 2.9 3.9 2.9-1.7 1.3-3.8 2-5.9 2H1c2 1.3 4.3 2 6.6 2 8 0 12.4-6.6 12.4-12.4v-.6c.8-.6 1.5-1.3 2-2.1Z" />
        </svg>
      </button>
    </>
  );
}

export const durationText = (min?: number | null) =>
  !min ? "" : min >= 60 ? `${Math.floor(min / 60)} hr ${min % 60} min` : `${min} min`;
