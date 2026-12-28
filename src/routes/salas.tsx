import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Power, Radio, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/social/UserAvatar";
import { UserName } from "@/components/social/VerifiedBadge";
import { useAuth } from "@/lib/auth";
import { agoText, closeRoom, roomsQuery, type RoomCard } from "@/lib/rooms";

export const Route = createFileRoute("/salas")({
  head: () => ({
    meta: [
      { title: "Assistir junto - Salas da comunidade - Better Anime" },
      { name: "description", content: "Salas abertas para assistir anime junto em tempo real, com chat escrito e de voz." },
    ],
  }),
  component: RoomsPage,
});

function RoomsPage() {
  const { session, ready } = useAuth();
  const [mine, setMine] = useState(false);
  const rooms = useQuery({ ...roomsQuery(mine), enabled: !!session });
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1140px] overflow-x-clip px-4 pb-14 pt-8 xl:px-0">
      <nav aria-label="Você está em" className="text-[13.5px] text-white/50">
        <Link to="/" className="hover:text-white">Início</Link> <span aria-hidden="true">›</span> Assistir junto
      </nav>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-bold leading-tight sm:text-[38px]">{mine ? "Minhas salas" : "Salas da comunidade"}</h1>
          <p className="mt-1 text-[15px] text-white/60">
            {mine ? "Suas salas abertas. Sem você, a sala fecha sozinha depois de 12 horas." : "Salas abertas por quem está assistindo agora. Entre e assista junto, em tempo real."}
          </p>
        </div>
        {session && (
          <div className="flex rounded-full bg-white/5 p-1 ring-1 ring-white/10" role="tablist" aria-label="Salas">
            {[false, true].map((m) => (
              <button key={String(m)} type="button" role="tab" aria-selected={mine === m} onClick={() => setMine(m)} className={`h-10 rounded-full px-5 text-[14px] font-semibold transition ${mine === m ? "bg-[var(--ba)] text-white" : "text-white/70 hover:text-white"}`}>
                {m ? "Minhas salas" : "Comunidade"}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 rounded-xl bg-[var(--ba-soft)] px-4 py-3 text-[14px] text-white/80">
        Para criar uma sala, abra um episódio e toque em <b>Assistir junto</b>. Mande o link para os amigos e conversem pelo chat escrito ou de voz.
      </p>

      {!ready ? null : !session ? (
        <div className="mt-10 rounded-2xl bg-white/5 p-8 text-center ring-1 ring-white/10">
          <p className="text-[17px] font-semibold">Entre na sua conta para ver e entrar nas salas.</p>
          <div className="mt-5 flex justify-center gap-3">
            <Link to="/login" className="rounded-full bg-[var(--ba)] px-6 py-2.5 font-semibold hover:bg-[var(--ba-hover)]">Entrar</Link>
            <Link to="/registrar" className="rounded-full bg-white/10 px-6 py-2.5 font-semibold hover:bg-white/20">Criar conta</Link>
          </div>
        </div>
      ) : rooms.isPending ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="aspect-[16/10] animate-pulse rounded-2xl bg-white/5" />)}
        </div>
      ) : rooms.isError ? (
        <p className="mt-10 text-center text-white/60">Não foi possível carregar as salas. <button type="button" onClick={() => void rooms.refetch()} className="text-[var(--ba-text)] hover:underline">Tentar de novo</button></p>
      ) : rooms.data.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-white/5 p-10 text-center ring-1 ring-white/10">
          <Users className="mx-auto h-12 w-12 text-white/40" />
          <p className="mt-3 text-[17px] font-semibold">{mine ? "Você não tem salas abertas." : "Nenhuma sala aberta agora."}</p>
          <p className="mt-1 text-white/60">Abra um episódio e toque em Assistir junto para criar a primeira.</p>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.data.map((r) => <RoomCardItem key={r.id} room={r} now={now} mine={mine} />)}
        </ul>
      )}
    </div>
  );
}

function RoomCardItem({ room: r, now, mine }: { room: RoomCard; now: number; mine: boolean }) {
  const qc = useQueryClient();
  const art = r.backdrop || r.poster;
  const close = async () => {
    try {
      await closeRoom(r.id);
      toast.success("Sala encerrada.");
      await qc.invalidateQueries({ queryKey: ["rooms"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível encerrar.");
    }
  };
  return (
    <li className="min-w-0">
      <Link to="/sala/$roomId" params={{ roomId: r.id }} className="group block">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#1b1c24] ring-1 ring-white/10 transition group-hover:ring-[var(--ba-hover)]">
          {art && <img src={art} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-xl" />}
          {r.poster && <img src={r.poster} alt="" loading="lazy" className="absolute left-1/2 top-1/2 aspect-[2/3] h-[68%] max-w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-lg object-cover shadow-2xl transition group-hover:scale-105" />}
          <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-bold backdrop-blur ${r.owner_here ? "bg-red-600 text-white" : "bg-black/55 text-white/80"}`}>
            {r.owner_here ? <Radio className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />} {r.owner_here ? "Ao vivo" : "Inativa"}
          </span>
          {r.people > 0 && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[12.5px] font-semibold backdrop-blur">
              <Users className="h-3.5 w-3.5" /> {r.people}
            </span>
          )}
          {!r.is_public && <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[12px] backdrop-blur">Só com o link</span>}
        </div>
        <div className="mt-3 flex min-w-0 gap-3">
          <UserAvatar id={r.owner_id} name={r.owner_name} url={r.owner_avatar} size={46} className="ring-2 ring-white/15 rounded-full" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold text-[var(--ba-text)]">{r.anime_title}</p>
            <p className="line-clamp-2 text-[15px] font-semibold leading-snug">{r.title}</p>
            <p className="mt-0.5 flex min-w-0 items-center gap-1 text-[13.5px] text-white/55">
              <UserName name={r.owner_name} verified={r.owner_verified} size={14} />
              <span aria-hidden="true">•</span>
              <span className="shrink-0">{now ? agoText(r.created_at, now) : ""}</span>
            </p>
          </div>
        </div>
      </Link>
      {mine && (
        <button type="button" onClick={() => void close()} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-[13px] text-white/75 ring-1 ring-white/10 hover:bg-red-600 hover:text-white">
          <Power className="h-3.5 w-3.5" /> Encerrar sala
        </button>
      )}
    </li>
  );
}
