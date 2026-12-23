import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, Tv, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { FollowButton } from "@/components/social/FollowButton";
import { UserAvatar } from "@/components/social/UserAvatar";
import { UserName } from "@/components/social/VerifiedBadge";
import { useAuth } from "@/lib/auth";
import { connectionsQuery, searchUsersQuery, seenText, type Connection, type PublicUser } from "@/lib/social";

export const Route = createFileRoute("/amigos")({
  head: () => ({
    meta: [
      { title: "Amigos - Better Anime" },
      { name: "description", content: "Seus amigos no Better Anime: quem está online e em qual sala." },
    ],
  }),
  component: FriendsPage,
});

type Tab = "friends" | "following" | "followers";
const TABS: { key: Tab; label: string }[] = [
  { key: "friends", label: "Amigos" },
  { key: "following", label: "Seguindo" },
  { key: "followers", label: "Seguidores" },
];

function FriendsPage() {
  const { session, ready } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("friends");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [now, setNow] = useState(0);
  const conns = useQuery({ ...connectionsQuery(), enabled: !!session });
  const found = useQuery({ ...searchUsersQuery(term), enabled: !!session && term.trim().length >= 2 });

  useEffect(() => {
    if (ready && !session) void navigate({ to: "/login" });
  }, [ready, session, navigate]);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => setTerm(q), 350);
    return () => window.clearTimeout(t);
  }, [q]);

  const all = conns.data ?? [];
  const lists: Record<Tab, Connection[]> = {
    friends: all.filter((c) => c.i_follow && c.follows_me),
    following: all.filter((c) => c.i_follow),
    followers: all.filter((c) => c.follows_me),
  };
  const shown = lists[tab];
  const online = lists.friends.filter((c) => c.online).length;

  return (
    <div className="mx-auto max-w-[820px] px-4 pb-14 pt-8">
      <h1 className="flex items-center gap-3 text-[30px] font-bold">
        <Users className="h-8 w-8 text-[var(--ba-text)]" /> Amigos
      </h1>
      <p className="mt-1 text-white/60">Quando vocês dois se seguem, viram amigos e veem quando o outro está online e em qual sala.</p>

      <label className="mt-6 flex h-12 items-center gap-2 rounded-xl bg-white/5 px-4 ring-1 ring-white/10 focus-within:ring-[var(--ba-hover)]">
        <Search className="h-5 w-5 text-white/50" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar pessoas pelo nome" aria-label="Procurar pessoas pelo nome" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-white/40" />
      </label>

      {term.trim().length >= 2 ? (
        <section className="mt-5">
          <h2 className="mb-2 text-[15px] font-semibold text-white/70">Resultados</h2>
          {found.isPending ? (
            <p className="py-6 text-center text-white/50">Procurando…</p>
          ) : (found.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-white/50">Ninguém com esse nome.</p>
          ) : (
            <ul className="divide-y divide-white/5 rounded-2xl bg-white/[0.03] ring-1 ring-white/10">
              {found.data?.map((u) => <PersonRow key={u.id} user={u} now={now} />)}
            </ul>
          )}
        </section>
      ) : (
        <>
          <div role="tablist" aria-label="Listas" className="mt-6 flex gap-2">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`h-10 rounded-full px-4 text-[14px] font-semibold transition ${tab === t.key ? "bg-[var(--ba)] text-white" : "bg-white/5 text-white/70 ring-1 ring-white/10 hover:text-white"}`}>
                {t.label} <span className="ml-1 opacity-70">{lists[t.key].length}</span>
              </button>
            ))}
          </div>
          {tab === "friends" && lists.friends.length > 0 && <p className="mt-3 text-[13.5px] text-emerald-300">{online} {online === 1 ? "amigo online" : "amigos online"} agora</p>}
          {conns.isPending ? (
            <div className="mt-4 h-40 animate-pulse rounded-2xl bg-white/5" />
          ) : shown.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-white/5 p-8 text-center text-white/60 ring-1 ring-white/10">
              {tab === "followers" ? "Ninguém segue você ainda." : tab === "following" ? "Você ainda não segue ninguém. Procure pelo nome acima." : "Sem amigos ainda. Siga alguém e, quando a pessoa seguir de volta, ela aparece aqui."}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-white/5 rounded-2xl bg-white/[0.03] ring-1 ring-white/10">
              {shown.map((u) => <PersonRow key={u.id} user={u} now={now} />)}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function PersonRow({ user: u, now }: { user: PublicUser | Connection; now: number }) {
  const room = "room_id" in u && u.room_id ? { id: u.room_id, title: u.room_title ?? "uma sala" } : null;
  const friend = u.i_follow && u.follows_me;
  const status = room ? null : friend ? seenText(u, now) : u.online ? "Online" : "";
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Link to="/u/$id" params={{ id: u.id }} className="shrink-0">
        <UserAvatar id={u.id} name={u.name} url={u.avatar_url} size={48} online={u.online} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link to="/u/$id" params={{ id: u.id }} className="block text-[15.5px] font-semibold hover:underline">
          <UserName name={u.name} verified={u.verified} />
        </Link>
        {room ? (
          <Link to="/sala/$roomId" params={{ roomId: room.id }} className="mt-0.5 inline-flex max-w-full items-center gap-1 text-[13px] text-emerald-300 hover:underline">
            <Tv className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Na sala: {room.title}</span>
          </Link>
        ) : (
          status && <p className={`text-[13px] ${u.online ? "text-emerald-300" : "text-white/50"}`}>{status}</p>
        )}
      </div>
      <FollowButton id={u.id} iFollow={u.i_follow} followsMe={u.follows_me} small />
    </li>
  );
}
