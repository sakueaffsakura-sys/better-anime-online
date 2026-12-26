import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { UserAvatar } from "@/components/social/UserAvatar";
import { UserName } from "@/components/social/VerifiedBadge";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/ranking")({
  head: () => ({
    meta: [
      { title: "Ranking - Better Anime" },
      { name: "description", content: "Quem mais assistiu episódios no Better Anime." },
    ],
  }),
  component: RankingPage,
});

const RowSchema = z.object({
  pos: z.number(), id: z.string(), name: z.string().nullish(), avatar_url: z.string().nullish(),
  verified: z.boolean().nullish(), episodes: z.number(), me: z.boolean().nullish(),
});
type Scope = "all" | "friends";
const MEDAL = ["🥇", "🥈", "🥉"];

function RankingPage() {
  const { session, ready } = useAuth();
  const [scope, setScope] = useState<Scope>("all");
  const list = useQuery({
    queryKey: ["ranking", scope],
    enabled: !!session,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase().rpc("watch_ranking", { p_scope: scope, p_limit: 50 });
      if (error) throw error;
      return z.array(RowSchema).parse(data);
    },
  });
  if (ready && !session) {
    return (
      <div className="mx-auto my-16 max-w-md px-6 text-center">
        <h1 className="text-2xl font-bold">Entre para ver o ranking</h1>
        <Link to="/login" className="mt-6 inline-block rounded-full bg-[var(--ba)] px-6 py-3 font-semibold hover:bg-[var(--ba-hover)]">Entrar</Link>
      </div>
    );
  }
  const rows = list.data ?? [];
  const mine = rows.find((r) => r.me);
  return (
    <div className="mx-auto max-w-[720px] px-4 pb-16 pt-10">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><Trophy className="h-6 w-6 text-amber-300" /> Ranking</h1>
      <p className="mt-1 text-sm text-white/55">Quem mais assistiu episódios no Better Anime (somando todos os perfis da conta).</p>
      <div className="mt-5 inline-flex rounded-full bg-white/5 p-1 ring-1 ring-white/10">
        {(["all", "friends"] as const).map((s) => (
          <button key={s} type="button" onClick={() => setScope(s)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${scope === s ? "bg-[var(--ba)] text-white" : "text-white/60 hover:text-white"}`}>
            {s === "all" ? "Geral" : "Entre amigos"}
          </button>
        ))}
      </div>
      {mine && (
        <p className="mt-4 rounded-xl bg-[var(--ba)]/15 px-4 py-3 text-sm ring-1 ring-[var(--ba)]/40">
          Você está em <b>{mine.pos}º</b> com <b>{mine.episodes}</b> episódio(s).
        </p>
      )}
      <ol className="mt-4 space-y-2">
        {list.isPending && Array.from({ length: 8 }, (_, i) => <li key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />)}
        {rows.map((r) => (
          <li key={r.id} className={`flex items-center gap-3 rounded-xl px-4 py-2.5 ${r.me ? "bg-[var(--ba)]/15 ring-1 ring-[var(--ba)]/40" : "bg-white/[0.04]"}`}>
            <span className="w-8 text-center text-lg font-bold text-white/70">{MEDAL[r.pos - 1] ?? `${r.pos}º`}</span>
            <Link to="/u/$id" params={{ id: r.id }} className="flex min-w-0 flex-1 items-center gap-3">
              <UserAvatar id={r.id} name={r.name ?? "U"} url={r.avatar_url ?? ""} size={38} />
              <UserName name={r.name ?? "Usuário"} verified={!!r.verified} size={15} />
            </Link>
            <span className="shrink-0 text-sm font-semibold text-white/80">{r.episodes} ep.</span>
          </li>
        ))}
        {!list.isPending && rows.length === 0 && (
          <li className="rounded-xl bg-white/[0.04] p-4 text-sm text-white/55">
            {scope === "friends" ? "Nenhum amigo assistiu ainda. Chame seus amigos!" : "Ninguém no ranking ainda."}
          </li>
        )}
      </ol>
    </div>
  );
}
