import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Power } from "lucide-react";
import { RoomView } from "@/components/room/RoomView";
import { useAuth } from "@/lib/auth";
import { roomQuery } from "@/lib/rooms";

export const Route = createFileRoute("/sala/$roomId")({
  head: () => ({
    meta: [
      { title: "Sala - Assistir junto - Better Anime" },
      { name: "description", content: "Assista anime junto com seus amigos no Better Anime, com chat escrito e de voz." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RoomPage,
});

function RoomPage() {
  const { roomId } = Route.useParams();
  const { session, ready } = useAuth();
  const room = useQuery({ ...roomQuery(roomId), enabled: !!session });

  if (!ready || (session && room.isPending)) return <div className="mx-auto mt-6 h-[70vh] max-w-[1600px] animate-pulse rounded-2xl bg-white/5" />;
  if (!session) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-bold">Entre para assistir junto</h1>
        <p className="mt-2 text-white/60">As salas são para quem tem conta. Entre ou crie a sua em poucos segundos.</p>
        <div className="mt-6 flex gap-3">
          <Link to="/login" className="rounded-full bg-[var(--ba)] px-6 py-3 font-semibold hover:bg-[var(--ba-hover)]">Entrar</Link>
          <Link to="/registrar" className="rounded-full bg-white/10 px-6 py-3 font-semibold hover:bg-white/20">Criar conta</Link>
        </div>
      </div>
    );
  }
  if (room.isError || !room.data) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <Power className="h-12 w-12 text-white/50" />
        <h1 className="mt-4 text-2xl font-bold">Sala não encontrada</h1>
        <p className="mt-2 text-white/60">Ela pode ter sido encerrada pelo dono ou fechada depois de 12 horas sem ele.</p>
        <Link to="/salas" className="mt-6 rounded-full bg-[var(--ba)] px-6 py-3 font-semibold hover:bg-[var(--ba-hover)]">Ver salas abertas</Link>
      </div>
    );
  }
  return <RoomView key={room.data.id} initial={room.data} uid={session.user.id} />;
}
