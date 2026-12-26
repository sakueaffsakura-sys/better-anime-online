import { useQueryClient } from "@tanstack/react-query";
import { Ban, Flag, MoreHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const REASONS = [
  ["spam", "Spam ou propaganda"],
  ["ofensivo", "Ofensivo ou assédio"],
  ["falso", "Conta falsa ou se passando por outra pessoa"],
  ["conteudo", "Foto, nome ou banner impróprio"],
  ["outro", "Outro motivo"],
] as const;

/** Menu "⋯" no perfil de outra pessoa: bloquear / desbloquear e denunciar. */
export function SafetyMenu({ id, name }: { id: string; name: string }) {
  const { session } = useAuth();
  const me = session?.user.id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [blocked, setBlocked] = useState<boolean | null>(null);
  const [reason, setReason] = useState<(typeof REASONS)[number][0]>("spam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!me) return;
    void supabase().from("user_blocks").select("blocked").eq("blocker", me).eq("blocked", id).maybeSingle()
      .then(({ data }) => setBlocked(!!data));
  }, [me, id]);

  const toggleBlock = async () => {
    if (!me) return;
    if (!blocked && !confirm(`Bloquear ${name}? Vocês deixam de se seguir, a pessoa não pode te chamar para salas e os comentários dela somem para você.`)) return;
    setBusy(true);
    const { error } = blocked
      ? await supabase().from("user_blocks").delete().eq("blocker", me).eq("blocked", id)
      : await supabase().from("user_blocks").insert({ blocker: me, blocked: id });
    setBusy(false);
    setOpen(false);
    if (error) return void toast.error("Não foi possível agora. Tente de novo.");
    setBlocked(!blocked);
    toast.success(blocked ? `${name} desbloqueado` : `${name} bloqueado`);
    void qc.invalidateQueries();
  };

  const sendReport = async () => {
    setBusy(true);
    const { data, error } = await supabase().rpc("report_user", { p_user: id, p_reason: reason, p_details: details.trim() });
    setBusy(false);
    const msg = error ? "Não foi possível agora. Tente de novo." : z.string().catch("").parse(data);
    if (msg) return void toast.error(msg);
    setReporting(false);
    setDetails("");
    toast.success("Denúncia enviada. A equipe vai analisar.");
  };

  if (!me || me === id) return null;
  return (
    <div className="relative">
      <button type="button" aria-label="Mais opções" onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10 hover:bg-white/15">
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-20 w-56 overflow-hidden rounded-xl bg-[#22232d] text-left shadow-xl ring-1 ring-white/10">
          <button type="button" disabled={busy || blocked === null} onClick={() => void toggleBlock()}
            className="flex w-full items-center gap-2 px-4 py-3 text-[14px] hover:bg-white/10">
            <Ban className="h-4 w-4" /> {blocked ? "Desbloquear" : "Bloquear"}
          </button>
          <button type="button" onClick={() => { setOpen(false); setReporting(true); }}
            className="flex w-full items-center gap-2 px-4 py-3 text-[14px] text-rose-300 hover:bg-white/10">
            <Flag className="h-4 w-4" /> Denunciar
          </button>
        </div>
      )}
      <Dialog open={reporting} onOpenChange={setReporting}>
        <DialogContent className="max-w-md bg-[#1b1c24] text-white">
          <DialogHeader>
            <DialogTitle>Denunciar {name}</DialogTitle>
            <DialogDescription>A equipe do Better Anime vê a denúncia. A pessoa não fica sabendo quem denunciou.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {REASONS.map(([k, label]) => (
              <label key={k} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5">
                <input type="radio" name="motivo" checked={reason === k} onChange={() => setReason(k)} /> {label}
              </label>
            ))}
            <textarea value={details} onChange={(e) => setDetails(e.target.value.slice(0, 500))} placeholder="Conte o que aconteceu (opcional)"
              className="mt-1 h-24 w-full rounded-lg bg-[#131219] p-3 text-[14px] outline-none ring-1 ring-white/10 focus:ring-[var(--ba)]" />
            <button type="button" disabled={busy} onClick={() => void sendReport()}
              className="w-full rounded-full bg-rose-500 py-2.5 font-semibold hover:bg-rose-400 disabled:opacity-50">
              {busy ? "Enviando…" : "Enviar denúncia"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
