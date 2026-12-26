import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Tv, UserCog } from "lucide-react";
import { useEffect, useState } from "react";
import { FollowButton } from "@/components/social/FollowButton";
import { UserAvatar } from "@/components/social/UserAvatar";
import { BannerMedia } from "@/components/social/BannerMedia";
import { VerifiedBadge } from "@/components/social/VerifiedBadge";
import { SafetyMenu } from "@/components/social/SafetyMenu";
import { useAuth } from "@/lib/auth";
import { seenText, userCardQuery } from "@/lib/social";

const ROLE_LABEL = { parceiro: "🤝 Parceiro", uploader: "⬆ Uploader", moderador: "🛡 Moderador" } as const;
const ROLE_STYLE = {
  parceiro: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/50",
  uploader: "bg-sky-400/15 text-sky-300 ring-sky-400/50",
  moderador: "bg-pink-400/15 text-pink-300 ring-pink-400/50",
} as const;

export const Route = createFileRoute("/u/$id")({
  head: () => ({
    meta: [
      { title: "Perfil - Better Anime" },
      { name: "description", content: "Perfil no Better Anime." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { id } = Route.useParams();
  const { session, ready } = useAuth();
  const card = useQuery({ ...userCardQuery(id), enabled: !!session });
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);

  if (!ready || (session && card.isPending)) return <div className="mx-auto my-12 h-80 max-w-[460px] animate-pulse rounded-3xl bg-white/5" />;
  if (!session) {
    return (
      <div className="mx-auto my-16 max-w-md px-6 text-center">
        <h1 className="text-2xl font-bold">Entre para ver perfis</h1>
        <Link to="/login" className="mt-6 inline-block rounded-full bg-[var(--ba)] px-6 py-3 font-semibold hover:bg-[var(--ba-hover)]">Entrar</Link>
      </div>
    );
  }
  const u = card.data;
  if (!u) return <p className="mx-auto my-16 max-w-md px-6 text-center text-white/60">Conta não encontrada.</p>;
  const me = session.user.id === u.id;
  const friend = u.i_follow && u.follows_me;

  return (
    <div className="mx-auto max-w-[460px] px-4 pb-14 pt-10">
      <section className="overflow-hidden rounded-3xl bg-[#1b1c24] ring-1 ring-white/10">
        {u.banner_url ? (
          <div className="relative w-full bg-[#14151c]">
            <BannerMedia url={u.banner_url} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#1b1c24] to-transparent" />
          </div>
        ) : (
          <div className="h-24 bg-[linear-gradient(120deg,var(--ba),#1b1c24)]" />
        )}
        <div className="-mt-14 flex flex-col items-center px-6 pb-7 text-center">
          <span className="rounded-full ring-4 ring-[#1b1c24]">
            <UserAvatar id={u.id} name={u.name} url={u.avatar_url} size={112} online={u.online} />
          </span>
          <h1 className="mt-3 flex max-w-full items-center gap-1.5 text-[24px] font-bold">
            <span className="truncate">{u.name}</span>
            {u.verified && <VerifiedBadge size={22} />}
          </h1>
          {u.verified && <p className="text-[13px] font-semibold text-[#1d9bf0]">Conta verificada</p>}
          {u.staff_role && (
            <span className={`mt-1.5 rounded-full px-3 py-0.5 text-[12px] font-bold ring-1 ${ROLE_STYLE[u.staff_role]}`}>
              {ROLE_LABEL[u.staff_role]}
            </span>
          )}
          <p className={`mt-1 text-[13.5px] ${u.online ? "text-emerald-300" : "text-white/50"}`}>{u.online ? "Online agora" : me || friend ? seenText(u, now) : "Offline"}</p>

          <div className="mt-5 flex gap-8">
            <div><p className="text-[20px] font-bold">{u.followers}</p><p className="text-[13px] text-white/55">Seguidores</p></div>
            <div><p className="text-[20px] font-bold">{u.following}</p><p className="text-[13px] text-white/55">Seguindo</p></div>
          </div>

          {u.room_id && (
            <Link to="/sala/$roomId" params={{ roomId: u.room_id }} className="mt-5 flex w-full items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-left text-[14px] text-emerald-200 ring-1 ring-emerald-400/20 hover:bg-emerald-500/20">
              <Tv className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1 truncate">Na sala: {u.room_title}</span>
              <span className="font-semibold">Entrar</span>
            </Link>
          )}

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {me ? (
              <Link to="/perfil" hash="conta" className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white/10 px-5 font-semibold ring-1 ring-white/15 hover:bg-white/20">
                <UserCog className="h-4 w-4" /> Editar minha conta
              </Link>
            ) : (
              <FollowButton id={u.id} iFollow={u.i_follow} followsMe={u.follows_me} />
            )}
            <Link to="/amigos" className="inline-flex h-11 items-center rounded-full bg-white/5 px-5 font-semibold ring-1 ring-white/10 hover:bg-white/15">Amigos</Link>
            {!me && <SafetyMenu id={u.id} name={u.name} />}
          </div>
          {!me && u.follows_me && !u.i_follow && <p className="mt-3 text-[13px] text-white/55">Segue você. Siga de volta para virarem amigos.</p>}
          {u.created_at && (
            <p className="mt-5 flex items-center gap-1.5 text-[13px] text-white/45">
              <CalendarDays className="h-4 w-4" /> No Better Anime desde {new Date(u.created_at).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
