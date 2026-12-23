import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
});
const CommentsSchema = z.array(CommentSchema);
const ProfileSchema = z.object({ name: z.string().nullish(), avatar_url: z.string().nullish() }).nullable();

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

// Mesma tabela e chave do app: "/anime/ID:temporada:episódio".
export function Comments({ episodeKey }: { episodeKey: string }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  const [body, setBody] = useState("");

  const comments = useQuery({
    queryKey: ["comments", episodeKey],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase()
        .from("episode_comments")
        .select("id,user_id,author_name,author_avatar,author_verified,body,created_at")
        .eq("episode_key", episodeKey)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return CommentsSchema.parse(data);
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
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setBody("");
      await qc.invalidateQueries({ queryKey: ["comments", episodeKey] });
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (commentId: number) => {
      const { error } = await supabase().from("episode_comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", episodeKey] }),
    onError: (e) => toast.error(e.message),
  });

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
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Escreva um comentário..."
              className="rounded-md border border-input bg-card p-3 text-sm outline-hidden focus:border-primary"
            />
            <button
              disabled={send.isPending || !body.trim()}
              className="self-end rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              Comentar
            </button>
          </form>
          <ul className="mt-4 space-y-3">
            {comments.data?.map((c) => (
              <li key={c.id} className="flex gap-3 rounded-md bg-card p-3">
                <Link to="/u/$id" params={{ id: c.user_id }} className="shrink-0" aria-label={`Perfil de ${c.author_name ?? "Usuário"}`}>
                  <UserAvatar id={c.user_id} name={c.author_name ?? "U"} url={c.author_avatar ?? ""} size={36} />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
                    <Link to="/u/$id" params={{ id: c.user_id }} className="min-w-0 hover:underline">
                      <UserName name={c.author_name ?? "Usuário"} verified={!!c.author_verified} size={15} />
                    </Link>
                    <span className="text-xs font-normal text-muted-foreground">{formatDate(c.created_at)}</span>
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{c.body}</p>
                </div>
                {c.user_id === userId && (
                  <button onClick={() => remove.mutate(c.id)} className="self-start text-xs text-muted-foreground hover:text-destructive">
                    Apagar
                  </button>
                )}
              </li>
            ))}
            {comments.data?.length === 0 && <li className="text-sm text-muted-foreground">Seja o primeiro a comentar.</li>}
          </ul>
        </>
      )}
    </section>
  );
}
