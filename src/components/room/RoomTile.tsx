import { Link } from "@tanstack/react-router";
import { Crown, Mic, MicOff, User } from "lucide-react";
import { colorOf, UserAvatar } from "@/components/social/UserAvatar";
import { UserName } from "@/components/social/VerifiedBadge";
import type { MemberStatus } from "./useRoomChannel";
import type { PeerState } from "./useVoice";

export type TileUser = { id: string; name: string; avatar: string; verified: boolean };

const STATUS: Record<MemberStatus, string> = { watching: "assistindo", paused: "pausado", away: "fora da aba" };

/** Quadro de uma pessoa na sala: cor própria, foto no meio, coroa no dono, nome com selo e se está falando. */
export function RoomTile({ user, owner, here, status, voice, muted, speaking, me, link }: { user: TileUser; owner: boolean; here: boolean; status: MemberStatus; voice: boolean; muted: boolean; speaking: boolean; me: boolean; link?: PeerState | undefined }) {
  const color = colorOf(user.id);
  const where = !here ? "fora da sala" : owner ? "na sala" : STATUS[status];
  return (
    <div
      className={`relative flex min-h-[150px] flex-col overflow-hidden rounded-2xl ring-1 transition ${speaking ? "ring-[3px] ring-[#3ecf6e]" : "ring-white/10"} ${here ? "" : "opacity-70"}`}
      style={{ background: `linear-gradient(160deg, ${color}55, ${color}22 60%, #1b1c24)` }}
    >
      <div className="flex flex-1 items-center justify-center py-4">
        <Link to="/u/$id" params={{ id: user.id }} className="relative" aria-label={`Perfil de ${user.name}`}>
          <span className={`block rounded-full ${speaking ? "shadow-[0_0_0_4px_#3ecf6e]" : ""}`}>
            <UserAvatar id={user.id} name={user.name} url={user.avatar} size={84} />
          </span>
          {owner && <Crown aria-label="Dono da sala" className="absolute -right-2 -top-3 h-7 w-7 rotate-[18deg] fill-[#f5c543] text-[#f5c543] drop-shadow" />}
        </Link>
      </div>
      <div className="flex items-end gap-2 px-3 pb-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-tight">
            <UserName name={me ? `${user.name} (você)` : user.name} verified={user.verified} size={15} />
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-white/70">
            {owner ? <Crown className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
            {owner ? "Dono" : "Membro"} · {where}
          </p>
          {link === "connecting" && <p className="mt-0.5 text-[12px] text-white/55">Ligando a voz…</p>}
          {link === "failed" && <p className="mt-0.5 text-[12px] text-amber-300">Voz sem conexão</p>}
        </div>
        {voice && (
          <span title={muted ? "Microfone desligado" : "Na voz"} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${muted ? "bg-red-500/80" : "bg-black/40"}`}>
            {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </span>
        )}
      </div>
    </div>
  );
}
