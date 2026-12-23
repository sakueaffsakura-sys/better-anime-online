import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Globe, Lock, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { createRoom, type NewRoom } from "@/lib/rooms";

const option = (on: boolean) => `flex flex-1 items-start gap-2.5 rounded-xl p-3 text-left ring-1 transition ${on ? "bg-[var(--ba-soft)] ring-[var(--ba-hover)]" : "bg-white/5 ring-white/10 hover:bg-white/10"}`;

/** "Assistir junto": cria uma sala com este episódio e abre a sala. */
export function WatchTogetherButton({ room, getPosition }: { room: Omit<NewRoom, "is_public" | "title" | "position">; getPosition: () => number }) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    try {
      const id = await createRoom({ ...room, title: title.trim(), is_public: isPublic, position: Math.max(0, Math.floor(getPosition())) });
      await qc.invalidateQueries({ queryKey: ["rooms"] });
      setOpen(false);
      void navigate({ to: "/sala/$roomId", params: { roomId: id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível criar a sala.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => (session ? setOpen(true) : void navigate({ to: "/login" }))}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--ba)] px-4 text-[14px] font-semibold hover:bg-[var(--ba-hover)]"
      >
        <Users className="h-4 w-4" /> Assistir junto
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md border-[var(--line)] bg-[var(--surface-2)] text-white">
          <DialogHeader>
            <DialogTitle>Criar sala para assistir junto</DialogTitle>
            <DialogDescription className="text-white/60">
              Você controla o vídeo e todos assistem no mesmo ponto, com chat escrito e de voz. A sala começa de onde você parou neste episódio. Se você sair por mais de 12 horas, a sala fecha sozinha e o chat é apagado.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
            className="space-y-4"
          >
            <label className="block">
              <span className="text-[13.5px] text-white/70">Nome da sala</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={`Assistindo ${room.anime_title}`} className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 outline-none ring-1 ring-white/15 placeholder:text-white/35 focus:ring-[var(--ba-hover)]" />
            </label>
            <div className="flex gap-2">
              <button type="button" aria-pressed={isPublic} onClick={() => setIsPublic(true)} className={option(isPublic)}>
                <Globe className="mt-0.5 h-5 w-5 shrink-0" />
                <span><b className="block text-[14px]">Pública</b><span className="text-[12.5px] text-white/60">Aparece em Salas da comunidade</span></span>
              </button>
              <button type="button" aria-pressed={!isPublic} onClick={() => setIsPublic(false)} className={option(!isPublic)}>
                <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                <span><b className="block text-[14px]">Só com o link</b><span className="text-[12.5px] text-white/60">Não aparece na lista</span></span>
              </button>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Cancelar</button>
              <button type="submit" disabled={busy} className="rounded-full bg-[var(--ba)] px-5 py-2 text-sm font-semibold hover:bg-[var(--ba-hover)] disabled:opacity-50">
                {busy ? "Criando…" : "Criar sala"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
