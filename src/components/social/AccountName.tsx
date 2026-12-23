import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { useNameCheck, userCardQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { VerifiedBadge } from "./VerifiedBadge";

/** Linhas da conta no "Minha lista": nome único (com troca), selo, seguidores e link do perfil público. */
export function AccountName() {
  const { session } = useAuth();
  const uid = session?.user.id ?? "";
  const card = useQuery({ ...userCardQuery(uid), enabled: !!uid });
  const [open, setOpen] = useState(false);
  const u = card.data;
  if (!u) return null;
  const label = "font-bold text-[#b9b9be]";
  return (
    <>
      <p className="flex items-center justify-center gap-1.5">
        <b className={label}>CONTA:</b>
        <span className="truncate text-white/85">{u.name}</span>
        {u.verified && <VerifiedBadge size={15} />}
        <button type="button" onClick={() => setOpen(true)} aria-label="Trocar o nome da conta" title="Trocar o nome" className="ml-0.5 rounded p-1 text-white/55 hover:bg-white/10 hover:text-white">
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </p>
      <p>
        <Link to="/amigos" className="hover:text-white"><b className={label}>SEGUIDORES:</b> {u.followers} · <b className={label}>SEGUINDO:</b> {u.following}</Link>
      </p>
      <p><Link to="/u/$id" params={{ id: u.id }} className="text-[var(--ba-text)] hover:underline">Ver meu perfil público</Link></p>
      {open && <RenameDialog current={u.name} onClose={() => setOpen(false)} />}
    </>
  );
}

function RenameDialog({ current, onClose }: { current: string; onClose: () => void }) {
  const { session } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState(current);
  const [busy, setBusy] = useState(false);
  const check = useNameCheck(name, current);
  const clean = name.trim().replace(/\s+/g, " ");
  const same = clean === current.trim();
  const save = async () => {
    if (!session) return;
    setBusy(true);
    const { error } = await supabase().from("profiles").update({ name: clean }).eq("id", session.user.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Nome da conta trocado.");
    await Promise.all([qc.invalidateQueries({ queryKey: ["user-card"] }), qc.invalidateQueries({ queryKey: ["profile"] })]);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm border-[var(--line)] bg-[var(--surface-2)] text-white">
        <DialogHeader>
          <DialogTitle>Nome da conta</DialogTitle>
          <DialogDescription className="text-white/60">É o nome que aparece nas salas, nos comentários e para quem te segue. Cada nome só pode ser usado por uma conta.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!check.message && !check.checking && !same) void save();
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoFocus aria-label="Nome da conta" className="h-11 w-full rounded-lg bg-black/30 px-3 outline-none ring-1 ring-white/15 focus:ring-[var(--ba-hover)]" />
          <p className={`mt-1.5 min-h-5 text-[13px] ${check.message ? "text-red-300" : "text-emerald-300"}`} aria-live="polite">
            {check.checking ? <span className="text-white/50">Conferindo…</span> : check.message || (!same && clean.length >= 2 ? "Nome livre!" : "")}
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Cancelar</button>
            <button type="submit" disabled={busy || same || check.checking || !!check.message || clean.length < 2} className="rounded-full bg-[var(--ba)] px-5 py-2 text-sm font-semibold hover:bg-[var(--ba-hover)] disabled:opacity-50">
              {busy ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
