import { createFileRoute, Link } from "@tanstack/react-router";
import { Tv } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/tv")({
  validateSearch: z.object({ c: z.string().max(8).optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: "Entrar na TV - Better Anime" },
      { name: "description", content: "Libere o Better Anime na sua TV com o código que aparece na tela." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TvPage,
});

const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

function TvPage() {
  const { c } = Route.useSearch();
  const { session } = useAuth();
  const [code, setCode] = useState(clean(c ?? ""));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const approve = async () => {
    setBusy(true);
    const { data, error } = await supabase().rpc("tv_login_approve", { p_code: code });
    setBusy(false);
    if (error) {
      toast.error("Não foi possível liberar agora. Tente de novo.");
      return;
    }
    if (typeof data === "string" && data) {
      toast.error(data);
      return;
    }
    setDone(true);
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 py-12 text-center text-white">
      <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#2f3ff7]">
        <Tv className="size-8" />
      </div>
      <h1 className="text-3xl font-extrabold">Entrar na TV</h1>
      {done ? (
        <>
          <p className="mt-3 text-white/80">Pronto! Sua TV vai entrar na conta em instantes.</p>
          <Link to="/" className="mt-6 rounded-full bg-[#2f3ff7] px-6 py-3 font-bold">
            Voltar ao site
          </Link>
        </>
      ) : !session ? (
        <>
          <p className="mt-3 text-white/80">Entre na sua conta neste celular para liberar a TV.</p>
          <Link to="/login" search={{ next: "tv", c: code }} className="mt-6 rounded-full bg-[#2f3ff7] px-6 py-3 font-bold">
            Entrar na conta
          </Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-white/80">Confira se o código é o mesmo que aparece na sua TV.</p>
          <input
            value={code}
            onChange={(e) => setCode(clean(e.target.value))}
            placeholder="ABC123"
            inputMode="text"
            autoCapitalize="characters"
            className="mt-6 w-full rounded-2xl border border-white/15 bg-[#14151f] py-4 text-center font-mono text-3xl font-bold tracking-[0.3em] outline-none focus:border-[#2f3ff7]"
          />
          <button
            type="button"
            disabled={code.length !== 6 || busy}
            onClick={() => void approve()}
            className="mt-5 w-full rounded-full bg-[#2f3ff7] py-3.5 font-bold disabled:opacity-40"
          >
            {busy ? "Liberando…" : "Liberar TV"}
          </button>
          <p className="mt-4 text-xs text-white/50">Só confirme códigos da sua própria TV: ela vai entrar na sua conta.</p>
        </>
      )}
    </div>
  );
}
