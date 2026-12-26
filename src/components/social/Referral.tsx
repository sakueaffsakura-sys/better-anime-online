import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const KEY = "ba-ref";
const INVITE_KEY = "ba-convite";
const CodeSchema = z.string().regex(/^[A-Z0-9]{3,20}$/);

/** Guarda o código do link do parceiro (?ref=CODIGO) e usa sozinho assim que a pessoa entra na conta. */
export function ReferralCatcher() {
  const { session } = useAuth();
  const uid = session?.user.id;
  useEffect(() => {
    try {
      const ref = new URLSearchParams(location.search).get("ref")?.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (ref && CodeSchema.safeParse(ref).success) localStorage.setItem(KEY, ref);
      // Link de convite de um amigo (?convite=ID): segue quem convidou assim que entrar.
      const inviter = new URLSearchParams(location.search).get("convite");
      if (inviter && z.string().uuid().safeParse(inviter).success) localStorage.setItem(INVITE_KEY, inviter);
    } catch { /* sem armazenamento */ }
  }, []);
  useEffect(() => {
    if (!uid) return;
    let inviter = "";
    try { inviter = localStorage.getItem(INVITE_KEY) || ""; } catch { return; }
    if (!inviter || inviter === uid || !z.string().uuid().safeParse(inviter).success) return;
    void supabase().from("follows").insert({ follower: uid, followee: inviter }).then(({ error }) => {
      try { localStorage.removeItem(INVITE_KEY); } catch { /* sem armazenamento */ }
      if (!error) toast.success("Você agora segue quem te convidou. Siga de volta e virem amigos!");
    });
  }, [uid]);
  useEffect(() => {
    if (!uid) return;
    let code = "";
    try { code = localStorage.getItem(KEY) || ""; } catch { return; }
    if (!CodeSchema.safeParse(code).success) return;
    void (async () => {
      const { data, error } = await supabase().rpc("use_referral_code", { p_code: code });
      if (error) return; // tenta de novo na próxima visita
      try { localStorage.removeItem(KEY); } catch { /* sem armazenamento */ }
      const reason = z.string().catch("").parse(data);
      if (!reason) toast.success(`Código de parceiro ${code} ativado!`);
    })();
  }, [uid]);
  return null;
}

/** Campo "Código de parceiro" em Minha lista (uma vez por conta). */
export function ReferralBox() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [used, setUsed] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!uid) return;
    void supabase().rpc("my_referral").then(({ data }) => setUsed(z.string().nullish().catch(null).parse(data) ?? ""));
  }, [uid]);
  if (!uid || used === null) return null;
  const send = async () => {
    setBusy(true);
    const { data, error } = await supabase().rpc("use_referral_code", { p_code: code });
    setBusy(false);
    const reason = error ? "Não foi possível agora. Tente de novo." : z.string().catch("").parse(data);
    if (reason) return void toast.error(reason);
    setUsed(code);
    toast.success(`Código ${code} ativado!`);
  };
  return (
    <p className="mt-2">
      <b className="font-bold text-[#b9b9be]">CÓDIGO DE PARCEIRO:</b>{" "}
      {used ? (
        <span className="text-white/80">{used}</span>
      ) : (
        <span className="mt-1.5 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20))}
            placeholder="Ex.: OTTAKU"
            aria-label="Código de parceiro"
            className="min-w-0 flex-1 rounded-[4px] bg-[#131219] px-3 py-1.5 text-white outline-none ring-1 ring-white/10 focus:ring-[var(--ba)]"
          />
          <button
            type="button"
            disabled={code.length < 3 || busy}
            onClick={() => void send()}
            className="rounded-[4px] bg-[var(--ba-btn)] px-3 py-1.5 text-white disabled:opacity-50"
          >
            {busy ? "…" : "Usar"}
          </button>
        </span>
      )}
    </p>
  );
}
