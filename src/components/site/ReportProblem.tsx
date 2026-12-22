import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// Mesmos motivos do app: os reportes caem na aba "Reportes" do painel.
const REASONS = [
  ["nao_carrega", "O vídeo não carrega"],
  ["travando", "Fica travando"],
  ["audio_legenda", "Áudio ou legenda com problema"],
  ["episodio_errado", "Episódio errado"],
  ["qualidade", "Qualidade ruim"],
  ["outro", "Outro problema"],
] as const;

type Props = {
  episodeKey: string;
  animePath: string;
  animeTitle: string;
  episodeLabel: string;
  /** Pedido de abrir vindo de fora (bandeira do player): muda a cada pedido. */
  request?: { n: number; reason?: string };
};

export function ReportProblem({ episodeKey, animePath, animeTitle, episodeLabel, request }: Props) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REASONS[0][0]);
  const handled = useRef(0);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const start = useCallback(() => {
    if (!session) {
      toast.info("Entre na sua conta para reportar um problema.");
      void navigate({ to: "/login" });
      return;
    }
    setOpen(true);
  }, [session, navigate]);

  // A bandeira do player e o "Reportar" do erro abrem esta mesma janela.
  useEffect(() => {
    if (!request || request.n === handled.current) return;
    handled.current = request.n;
    if (request.reason) setReason(request.reason);
    start();
  }, [request, start]);

  const send = async () => {
    setBusy(true);
    const { error } = await supabase().from("episode_reports").insert({
      episode_key: episodeKey,
      anime_path: animePath.slice(0, 120),
      anime_title: animeTitle.slice(0, 160),
      episode_label: episodeLabel.slice(0, 160),
      reason,
      details: details.trim().slice(0, 500),
    });
    setBusy(false);
    if (error) {
      toast.error("Não foi possível enviar agora. Tente de novo.");
      return;
    }
    toast.success("Obrigado! Vamos verificar este episódio.");
    setOpen(false);
    setDetails("");
  };

  return (
    <>
      <button onClick={start} className="inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-4 text-[14px] font-medium text-white/85 ring-1 ring-white/15 transition hover:bg-white/20 hover:text-white">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] font-black text-black">!</span>
        Reportar problema
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md border-[var(--line)] bg-[var(--surface-2)] text-white">
          <DialogHeader>
            <DialogTitle>Reportar problema</DialogTitle>
            <p className="text-sm text-muted-foreground">{animeTitle} • {episodeLabel}</p>
          </DialogHeader>
          <fieldset className="space-y-2">
            {REASONS.map(([code, text]) => (
              <label key={code} className="flex items-center gap-2 text-sm">
                <input type="radio" name="reason" value={code} checked={reason === code} onChange={() => setReason(code)} />
                {text}
              </label>
            ))}
          </fieldset>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Detalhes (opcional)"
            className="rounded-md border border-input bg-background p-2 text-sm"
          />
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="rounded-md px-4 py-2 text-sm hover:bg-accent">Cancelar</button>
            <button disabled={busy} onClick={() => void send()} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
              {busy ? "Enviando..." : "Enviar"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
