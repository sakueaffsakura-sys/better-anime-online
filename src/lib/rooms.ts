import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase, SUPABASE_KEY, SUPABASE_URL } from "./supabase";

// Salas para assistir junto: o dono controla o vídeo; quem entra acompanha no mesmo ponto.

export const RoomSchema = z.object({
  id: z.string(),
  owner_id: z.string(),
  title: z.string(),
  anime_id: z.string(),
  anime_title: z.string(),
  poster: z.string(),
  backdrop: z.string(),
  episode_id: z.string(),
  episode_label: z.string(),
  movie: z.boolean(),
  language: z.string(),
  is_public: z.boolean(),
  playing: z.boolean(),
  position: z.number(),
  state_at: z.string(),
  owner_seen_at: z.string(),
  created_at: z.string(),
});
export type Room = z.infer<typeof RoomSchema>;

const RoomCardSchema = z.object({
  id: z.string(),
  title: z.string(),
  anime_id: z.string(),
  anime_title: z.string(),
  poster: z.string(),
  backdrop: z.string(),
  episode_id: z.string(),
  episode_label: z.string(),
  movie: z.boolean(),
  is_public: z.boolean(),
  created_at: z.string(),
  owner_id: z.string(),
  owner_name: z.string(),
  owner_avatar: z.string().nullish().transform((v) => v ?? ""),
  owner_verified: z.boolean(),
  owner_here: z.boolean(),
  owner_seen_at: z.string(),
  people: z.number(),
});
export type RoomCard = z.infer<typeof RoomCardSchema>;

export const MessageSchema = z.object({
  id: z.number(),
  room_id: z.string(),
  user_id: z.string(),
  author_name: z.string(),
  author_avatar: z.string(),
  author_verified: z.boolean(),
  body: z.string(),
  created_at: z.string(),
});
export type RoomMessage = z.infer<typeof MessageSchema>;

const ROOM_COLUMNS = "id,owner_id,title,anime_id,anime_title,poster,backdrop,episode_id,episode_label,movie,language,is_public,playing,position,state_at,owner_seen_at,created_at";

export const roomsQuery = (mine: boolean) =>
  queryOptions({
    queryKey: ["rooms", mine ? "mine" : "public"],
    queryFn: async () => {
      const { data, error } = await supabase().rpc("list_rooms", { p_mine: mine });
      if (error) throw new Error(error.message);
      return z.array(RoomCardSchema).parse(data);
    },
    refetchInterval: 30_000,
  });

export const roomQuery = (id: string) =>
  queryOptions({
    queryKey: ["room", id],
    queryFn: async () => {
      const { data, error } = await supabase().from("watch_rooms").select(ROOM_COLUMNS).eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? RoomSchema.parse(data) : null;
    },
    staleTime: Infinity,
  });

export async function loadMessages(roomId: string) {
  const { data, error } = await supabase()
    .from("watch_room_messages")
    .select("id,room_id,user_id,author_name,author_avatar,author_verified,body,created_at")
    .eq("room_id", roomId)
    .order("id", { ascending: false })
    .limit(150);
  if (error) throw new Error(error.message);
  return z.array(MessageSchema).parse(data).toReversed();
}

export async function sendMessage(roomId: string, body: string) {
  const { error } = await supabase().from("watch_room_messages").insert({ room_id: roomId, body: body.trim().slice(0, 500) });
  if (error) throw new Error(error.message);
}

export type NewRoom = Pick<Room, "anime_id" | "anime_title" | "poster" | "backdrop" | "episode_id" | "episode_label" | "movie" | "language" | "is_public"> & {
  title?: string;
  /** Ponto (segundos) em que a sala começa: onde o dono estava no episódio. */
  position?: number;
};

export async function createRoom(room: NewRoom) {
  const { data, error } = await supabase().from("watch_rooms").insert(room).select("id").single();
  if (error) throw new Error(error.message);
  return z.object({ id: z.string() }).parse(data).id;
}

export type RoomPatch = Partial<Pick<Room, "playing" | "position" | "episode_id" | "episode_label" | "language" | "title" | "is_public">>;

export async function updateRoom(id: string, patch: RoomPatch) {
  const { data, error } = await supabase().from("watch_rooms").update(patch).eq("id", id).select(ROOM_COLUMNS).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? RoomSchema.parse(data) : null;
}

export async function closeRoom(id: string) {
  const { error } = await supabase().from("watch_rooms").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * Hora em ms de um horário do banco. O tempo real manda "2026-12-23 11:30:08.058586+00", que alguns
 * navegadores não entendem; vira "2026-12-23T11:30:08.058+00:00".
 */
export function tsMs(value: string) {
  const fixed = value.trim().replace(" ", "T").replace(/\.(\d{3})\d+/, ".$1").replace(/([+-]\d\d)$/, "$1:00");
  const t = Date.parse(fixed);
  return Number.isNaN(t) ? Date.parse(value) : t;
}

/**
 * Onde o vídeo da sala deve estar agora (segundos), pela hora do servidor. Se o dono sumiu sem pausar
 * (fechou o navegador, caiu a internet), o tempo para de contar pouco depois da última vez que ele
 * apareceu: ao voltar, a sala continua dali, e não horas depois.
 */
export function expectedPosition(room: Pick<Room, "playing" | "position" | "state_at" | "owner_seen_at">, serverNow: number) {
  if (!room.playing) return room.position;
  const at = tsMs(room.state_at);
  if (Number.isNaN(at)) return room.position;
  const seen = tsMs(room.owner_seen_at);
  const until = Number.isNaN(seen) ? serverNow : Math.min(serverNow, Math.max(seen, at) + 150_000);
  return room.position + Math.max(0, (until - at) / 1000);
}

/**
 * Dono saindo da sala: pausa a sala no ponto em que ele parou. Usa keepalive para o pedido chegar
 * mesmo quando a aba está fechando.
 */
export function pauseRoomOnLeave(id: string, position: number, accessToken: string) {
  try {
    void fetch(`${SUPABASE_URL}/rest/v1/watch_rooms?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      keepalive: true,
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ playing: false, position: Math.max(0, position) }),
    }).catch(() => undefined);
  } catch {
    // Sem rede: a sala para de contar sozinha pouco depois (veja expectedPosition).
  }
}

/** "há 5 min", "há 3 h", "há 2 dias". */
export function agoText(iso: string, now: number) {
  const m = Math.max(0, Math.round((now - tsMs(iso)) / 60_000));
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return `há ${d} ${d === 1 ? "dia" : "dias"}`;
}
