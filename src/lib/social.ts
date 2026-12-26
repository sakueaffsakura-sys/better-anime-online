import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

// Contas públicas (nome único, foto, selo de verificado, online) e o sistema de seguir.

export const PublicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  avatar_url: z.string().nullish().transform((v) => v ?? ""),
  verified: z.boolean().nullish().transform((v) => v ?? false),
  online: z.boolean().nullish().transform((v) => v ?? false),
  last_seen_at: z.string().nullish(),
  created_at: z.string().nullish(),
  i_follow: z.boolean().nullish().transform((v) => v ?? false),
  follows_me: z.boolean().nullish().transform((v) => v ?? false),
});
export type PublicUser = z.infer<typeof PublicUserSchema>;

const CardSchema = PublicUserSchema.extend({
  followers: z.number().nullish().transform((v) => v ?? 0),
  following: z.number().nullish().transform((v) => v ?? 0),
  room_id: z.string().nullish(),
  room_title: z.string().nullish(),
  /** Capa do perfil (banner da galeria do painel); vazio = capa padrão. */
  banner_url: z.string().nullish().transform((v) => (v?.startsWith("https://") ? v : "")),
  /** Selo da equipe: parceiro, uploader ou moderador ("" = nenhum). */
  staff_role: z.enum(["parceiro", "uploader", "moderador", ""]).nullish().catch("").transform((v) => v ?? ""),
});
export type UserCard = z.infer<typeof CardSchema>;

const ConnectionSchema = PublicUserSchema.omit({ created_at: true }).extend({ room_id: z.string().nullish(), room_title: z.string().nullish() });
export type Connection = z.infer<typeof ConnectionSchema>;

async function rpc<T>(fn: string, args: Record<string, unknown>, schema: z.ZodType<T>): Promise<T> {
  const { data, error } = await supabase().rpc(fn, args);
  if (error) throw new Error(error.message);
  return schema.parse(data);
}

export const userCardQuery = (id: string) =>
  queryOptions({
    queryKey: ["user-card", id],
    queryFn: async () => (await rpc("user_card", { p_id: id }, z.array(CardSchema)))[0] ?? null,
    refetchInterval: 60_000,
  });

export const connectionsQuery = () =>
  queryOptions({
    queryKey: ["connections"],
    queryFn: () => rpc("my_connections", {}, z.array(ConnectionSchema)),
    refetchInterval: 45_000,
  });

export const searchUsersQuery = (q: string) =>
  queryOptions({
    queryKey: ["search-users", q],
    enabled: q.trim().length >= 2,
    queryFn: () => rpc("search_users", { p_q: q.trim() }, z.array(PublicUserSchema)),
    staleTime: 30_000,
  });

/** Contas pelo id (nome, foto, selo e online), para a sala e listas. */
export const publicUsersQuery = (ids: string[]) =>
  queryOptions({
    queryKey: ["public-users", ids.toSorted().join(",")],
    enabled: ids.length > 0,
    queryFn: () => rpc("public_profiles", { p_ids: ids }, z.array(PublicUserSchema)),
    staleTime: 60_000,
  });

/** Seguir ou deixar de seguir. Atualiza o cartão, a lista de amigos e as buscas. */
export function useFollow() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ id, follow }: { id: string; follow: boolean }) => {
      if (!session) throw new Error("Entre na sua conta para seguir.");
      const sb = supabase();
      const { error } = follow
        ? await sb.from("follows").insert({ follower: session.user.id, followee: id })
        : await sb.from("follows").delete().eq("follower", session.user.id).eq("followee", id);
      if (error && error.code !== "23505") throw new Error(error.message);
    },
    onSettled: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["user-card"] }),
        qc.invalidateQueries({ queryKey: ["connections"] }),
        qc.invalidateQueries({ queryKey: ["search-users"] }),
        qc.invalidateQueries({ queryKey: ["public-users"] }),
      ]);
    },
  });
}

/** Confere se o nome está livre. Devolve "" quando pode usar, senão o motivo. */
export async function checkName(name: string): Promise<string> {
  const { data, error } = await supabase().rpc("name_available", { p_name: name });
  if (error) throw new Error(error.message);
  return typeof data === "string" ? data : "";
}

/** Confere o nome enquanto a pessoa digita (espera ela parar por meio segundo). */
export function useNameCheck(name: string, current = "") {
  const [state, setState] = useState<{ name: string; message: string; checking: boolean }>({ name: "", message: "", checking: false });
  useEffect(() => {
    const n = name.trim().replace(/\s+/g, " ");
    if (!n || n.toLowerCase() === current.trim().toLowerCase()) {
      setState({ name: n, message: "", checking: false });
      return;
    }
    setState({ name: n, message: "", checking: true });
    let alive = true;
    const t = window.setTimeout(() => {
      checkName(n)
        .then((message) => alive && setState({ name: n, message, checking: false }))
        .catch(() => alive && setState({ name: n, message: "", checking: false }));
    }, 500);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [name, current]);
  return state;
}

const DAY = 24 * 60 * 60 * 1000;

/** "Online", "Visto há 5 min", "Visto ontem"… (só aparece para amigos). */
export function seenText(u: { online: boolean; last_seen_at?: string | null | undefined }, now: number) {
  if (u.online) return "Online";
  if (!u.last_seen_at) return "Offline";
  const diff = now - new Date(u.last_seen_at).getTime();
  if (diff < 60 * 60 * 1000) return `Visto há ${Math.max(1, Math.round(diff / 60_000))} min`;
  if (diff < DAY) return `Visto há ${Math.round(diff / 3_600_000)} h`;
  if (diff < 2 * DAY) return "Visto ontem";
  return `Visto em ${new Date(u.last_seen_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
}

/** Chama um amigo (seguem um ao outro) para a sala: ele recebe um aviso com o link. "" = enviado; senão, o motivo. */
export async function inviteToRoom(room: string, user: string): Promise<string> {
  const { data, error } = await supabase().rpc("invite_to_room", { p_room: room, p_user: user });
  if (error) return error.message;
  return z.string().catch("").parse(data);
}
