import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { UserAvatar } from "@/components/social/UserAvatar";
import { UserName } from "@/components/social/VerifiedBadge";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const CommentSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  author_name: z.string().nullish(),
  author_avatar: z.string().nullish(),
  author_verified: z.boolean().nullish(),
  body: z.string(),
  created_at: z.string(),
  parent_id: z.number().nullish(),
  spoiler: z.boolean().nullish(),
  like_count: z.number().nullish(),
});
type Comment = z.infer<typeof CommentSchema> & { liked: boolean };
const CommentsSchema = z.array(CommentSchema);
const LikesSchema = z.array(z.object({ comment_id: z.number() }));
const ToggleSchema = z.object({ liked: z.boolean(), count: z.number() });
const ProfileSchema = z.object({ name: z.string().nullish(), avatar_url: z.string().nullish() }).nullable();

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

// Mesma tabela e chave do app: "/anime/ID:temporada:episódio". Respostas (um nível), curtidas e spoiler.
export function Comments({ episodeKey }: { episodeKey: string }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [revealed, setRevealed] = useState<number[]>([]);
  const key = ["comments", episodeKey];

  const comments = useQuery({
    queryKey: key,
    enabled: !!userId,
    queryFn: async (): Promise<Comment[]> => {
      const { data, error } = await supabase()
        .from("episode_comments")
        .select("id,user_id,author_name,author_avatar,author_verified,body,created_at,parent_id,spoiler,like_count")
        .eq("episode_key", episodeKey)
        .order("created_at", { ascending: false })
        .limit(150);
      if (error) throw error;
      const list = CommentsSchema.parse(data);
      const ids = list.map((c) => c.id);
      const { data: mine } = ids.length && userId
        ? await supabase().from("comment_likes").select("comment_id").eq("user_id", userId).in("comment_id", ids)
        : { data: [] };
      const liked = new Set(LikesSchema.catch([]).parse(mine).map((l) => l.comment_id));
      return list.map((c) => ({ ...c, liked: liked.has(c.id) }));
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Faça login para comentar");
      const text = body.trim().slice(0, 1000);
      const { data: p } = await supabase().from("profiles").select("name,avatar_url").eq("id", userId).maybeSingle();
      const profile = ProfileSchema.safeParse(p);
      const prof = profile.success ? profile.data : null;
      const { error } = await supabase().from("episode_comments").insert({
        episode_key: episodeKey,
        user_id: userId,
        author_name: prof?.name || session.user.email?.split("@")[0] || "Usuário",
        author_avatar: prof?.avatar_url ?? null,
        body: text,
        spoiler,
        parent_id: replyTo ? (replyTo.parent_id ?? replyTo.id) : null,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setBody("");
      setSpoiler(false);
      setReplyTo(null);
      await qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (commentId: number) => {
      const { error } = await supabase().from("episode_comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(e.message),
  });

  const like = useMutation({
    mutationFn: async (c: Comment) => {
      const { data, error } = await supabase().rpc("toggle_comment_like", { p_id: c.id });
      if (error) throw error;
      return { id: c.id, ...ToggleSchema.parse(data) };
    },
    onMutate: (c) => {
      qc.setQueryData<Comment[]>(key, (old) => old?.map((x) => x.id === c.id
        ? { ...x, liked: !x.liked, like_count: Math.max(0, (x.like_count ?? 0) + (x.liked ? -1 : 1)) } : x));
    },
    onSuccess: (r) => qc.setQueryData<Comment[]>(key, (old) => old?.map((x) => (x.id === r.id ? { ...x, liked: r.liked, like_count: r.count } : x))),
    onError: () => void qc.invalidateQueries({ queryKey: key }),
  });

  const all = comments.data ?? [];
  const top = all.filter((c) => !c.parent_id);
  const repliesOf = (id: number) => all.filter((c) => c.parent_id === id).toSorted((a, b) => a.created_at.localeCompare(b.created_at));

  const row = (c: Comment, reply: boolean) => {
    const hidden = !!c.spoiler && c.user_id !== userId && !revealed.includes(c.id);
    return (
      <li key={c.id} className={`flex gap-3 rounded-md bg-card p-3 ${reply ? "ml-10" : ""}`}>
        <Link to="/u/$id" params={{ id: c.user_id }} className="shrink-0" aria-label={`Perfil de ${c.author_name ?? "Usuário"}`}>
          <UserAvatar id={c.user_id} name={c.author_name ?? "U"} url={c.author_avatar ?? ""} size={reply ? 30 : 36} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
            <Link to="/u/$id" params={{ id: c.user_id }} className="min-w-0 hover:underline">
              <UserName name={c.author_name ?? "Usuário"} verified={!!c.author_verified} size={15} />
            </Link>
            <span className="text-xs font-normal text-muted-foreground">{formatDate(c.created_at)}</span>
          </p>
          {hidden ? (
            <button type="button" onClick={() => setRevealed((v) => [...v, c.id])}
              className="mt-1 rounded-md bg-rose-500/15 px-3 py-1.5 text-sm font-semibold text-rose-200 ring-1 ring-rose-400/30">
              ⚠ Spoiler — clique para ver
            </button>
          ) : (
            <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{c.body}</p>
          )}
          <div className="mt-1.5 flex items-center gap-4 text-xs text-muted-foreground">
            <button type="button" onClick={() => like.mutate(c)} aria-pressed={c.liked}
              className={`inline-flex items-center gap-1 hover:text-rose-300 ${c.liked ? "text-rose-400" : ""}`}>
              <Heart className={`h-3.5 w-3.5 ${c.liked ? "fill-current" : ""}`} /> {c.like_count ? c.like_count : "Curtir"}
            </button>
            <button type="button" onClick={() => setReplyTo(c)} className="font-semibold hover:text-foreground">Responder</button>
          </div>
        </div>
        {c.user_id === userId && (
          <button type="button" onClick={() => remove.mutate(c.id)} className="self-start text-xs text-muted-foreground hover:text-destructive">
            Apagar
          </button>
        )}
      </li>
    );
  };

  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-bold">Comentários</h2>
      {!userId ? (
        <p className="rounded-md bg-card p-4 text-sm text-muted-foreground">
          <Link to="/login" className="font-semibold text-primary">Entre na sua conta</Link> para ver e escrever comentários.
        </p>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (body.trim()) send.mutate();
            }}
            className="flex flex-col gap-2"
          >
            {replyTo && (
              <p className="flex items-center justify-between rounded-md bg-card/70 px-3 py-1.5 text-xs text-primary">
                Respondendo a {replyTo.author_name ?? "Usuário"}
                <button type="button" onClick={() => setReplyTo(null)} className="text-muted-foreground hover:text-foreground">✕</button>
              </p>
            )}
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder={replyTo ? "Escreva sua resposta..." : "Escreva um comentário..."}
              className="rounded-md border border-input bg-card p-3 text-sm outline-hidden focus:border-primary"
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} /> Tem spoiler
              </label>
              <button
                disabled={send.isPending || !body.trim()}
                className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {replyTo ? "Responder" : "Comentar"}
              </button>
            </div>
          </form>
          <ul className="mt-4 space-y-3">
            {top.flatMap((c) => [row(c, false), ...repliesOf(c.id).map((r) => row(r, true))])}
            {comments.data?.length === 0 && <li className="text-sm text-muted-foreground">Seja o primeiro a comentar.</li>}
          </ul>
        </>
      )}
    </section>
  );
}
