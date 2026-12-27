import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { maskEmail } from "@/lib/privacy";

/** E-mail picado e borrado; o olho mostra o e-mail inteiro por 8 segundos. */
export function PrivateEmail({ email }: { email: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => setShown(false), 8000);
    return () => window.clearTimeout(t);
  }, [shown]);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 align-middle">
      <span className={`truncate transition-[filter] duration-300 ${shown ? "" : "blur-[2.5px] select-none"}`}>
        {shown ? email : maskEmail(email)}
      </span>
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Esconder e-mail" : "Mostrar e-mail"}
        className="shrink-0 rounded p-0.5 text-[#8fa6e8] hover:text-white"
      >
        {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </span>
  );
}
