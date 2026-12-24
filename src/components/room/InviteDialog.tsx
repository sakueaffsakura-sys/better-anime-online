import { useQuery } from "@tanstack/react-query";
import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserAvatar } from "@/components/social/UserAvatar";
import { UserName } from "@/components/social/VerifiedBadge";
import { connectionsQuery, inviteToRoom, type Connection } from "@/lib/social";

const byOnline = (a: Connection, b: Connection) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, "pt-BR");

/** "Convidar": chama amigos direto (eles recebem um aviso com Entrar) ou manda o link. */
export function InviteDialog({ open, onOpenChange, roomId, here, onShare }: {
  open: boolean; onOpenChange: (v: boolean) => void; roomId: string; here: ReadonlySet<string>; onShare: () => void;
}) {
  const conns = useQuery({ ...connectionsQuery(), enabled: open });
  const [sent, setSent] = useState<Record<string, "ok" | "busy">>({});
  const friends = (conns.data ?? []).filter((c) => c.i_follow && c.follows_me).toSorted(byOnline);

  const call = async (c: Connection) => {
    setSent((s) => ({ ...s, [c.id]: "busy" }));
    const why = await inviteToRoom(roomId, c.id);
    if (why) {
      toast.error(why);
      setSent((s) => { const n = { ...s }; delete n[c.id]; return n; });
    } else {
      toast.success(`${c.name} foi chamado para a sala`);
      setSent((s) => ({ ...s, [c.id]: "ok" }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-[var(--line)] bg-[var(--surface-2)] text-white">
        <DialogHeader>
          <DialogTitle>Chamar para a sala</DialogTitle>
          <DialogDescription className="text-white/60">Seus amigos recebem um aviso com o botão Entrar.</DialogDescription>
        </DialogHeader>
        <div className="-mx-2 max-h-[45vh] overflow-y-auto">
          {conns.isPending && <p className="px-2 py-6 text-center text-sm text-white/50">Carregando amigos…</p>}
          {!conns.isPending && friends.length === 0 && (
            <p className="px-2 py-6 text-center text-sm text-white/55">Você ainda não tem amigos. Quando vocês se seguirem, eles aparecem aqui.</p>
          )}
          {friends.map((c) => {
            const inRoom = here.has(c.id), state = sent[c.id];
            return (
              <div key={c.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
                <UserAvatar id={c.id} name={c.name} url={c.avatar_url} size={40} online={c.online} />
                <div className="min-w-0 flex-1">
                  <UserName name={c.name} verified={c.verified} className="max-w-full text-[15px] font-semibold" />
                  <p className={`text-[12.5px] ${c.online ? "text-emerald-300" : "text-white/45"}`}>{inRoom ? "Já está na sala" : c.online ? "Online" : "Offline"}</p>
                </div>
                <button
                  type="button"
                  disabled={inRoom || state !== undefined}
                  onClick={() => void call(c)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--ba)] px-4 text-sm font-semibold hover:bg-[var(--ba-hover)] disabled:bg-white/10 disabled:text-white/60"
                >
                  {state === "ok" ? <><Check className="h-4 w-4" /> Chamado</> : state === "busy" ? "Chamando…" : inRoom ? "Na sala" : "Chamar"}
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={onShare} className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white/10 font-semibold ring-1 ring-white/15 hover:bg-white/15">
          <Share2 className="h-4 w-4" /> Mandar o link da sala
        </button>
      </DialogContent>
    </Dialog>
  );
}
