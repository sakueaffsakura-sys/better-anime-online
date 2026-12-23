import { REALTIME_SUBSCRIBE_STATES, type RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { MessageSchema, RoomSchema, type Room, type RoomMessage } from "@/lib/rooms";
import { supabase } from "@/lib/supabase";

// Canal em tempo real da sala: quem está nela (presença), mudanças do vídeo e do chat (banco)
// e os sinais da chamada de voz (broadcast).

export type MemberStatus = "watching" | "paused" | "away";
const MetaSchema = z.object({
  uid: z.string(),
  status: z.enum(["watching", "paused", "away"]).catch("watching"),
  voice: z.boolean().catch(false),
  muted: z.boolean().catch(false),
});
export type Member = z.infer<typeof MetaSchema>;
export type Signal = { from: string; to: string; kind: "offer" | "answer" | "ice" | "bye"; data: unknown };
const SignalSchema = z.object({ from: z.string(), to: z.string(), kind: z.enum(["offer", "answer", "ice", "bye"]), data: z.unknown() });

type Handlers = {
  onRoom: (room: Room) => void;
  onMessage: (m: RoomMessage) => void;
  onSignal: (s: Signal) => void;
  onClosed: () => void;
};

export function useRoomChannel(roomId: string, uid: string | undefined, handlers: Handlers) {
  const ref = useRef(handlers);
  const channel = useRef<RealtimeChannel | null>(null);
  const meta = useRef<Member | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!uid) return;
    meta.current ??= { uid, status: "paused", voice: false, muted: false };
    const ch = supabase().channel(`room:${roomId}`, { config: { presence: { key: uid }, broadcast: { self: false } } });
    channel.current = ch;
    ch.on("presence", { event: "sync" }, () => {
      const seen = new Map<string, Member>();
      for (const list of Object.values(ch.presenceState())) {
        for (const raw of list) {
          const m = MetaSchema.safeParse(raw);
          if (m.success) seen.set(m.data.uid, m.data);
        }
      }
      setMembers([...seen.values()]);
    });
    ch.on("broadcast", { event: "signal" }, ({ payload }) => {
      const s = SignalSchema.safeParse(payload);
      if (s.success && s.data.to === uid) ref.current.onSignal(s.data);
    });
    ch.on("broadcast", { event: "closed" }, () => ref.current.onClosed());
    ch.on("postgres_changes", { event: "UPDATE", schema: "public", table: "watch_rooms", filter: `id=eq.${roomId}` }, (p) => {
      const r = RoomSchema.safeParse(p.new);
      if (r.success) ref.current.onRoom(r.data);
    });
    ch.on("postgres_changes", { event: "INSERT", schema: "public", table: "watch_room_messages", filter: `room_id=eq.${roomId}` }, (p) => {
      const m = MessageSchema.safeParse(p.new);
      if (m.success) ref.current.onMessage(m.data);
    });
    ch.subscribe((status) => {
      if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
        setConnected(true);
        if (meta.current) void ch.track(meta.current);
      } else {
        setConnected(false);
      }
    });
    return () => {
      channel.current = null;
      setConnected(false);
      void supabase().removeChannel(ch);
    };
  }, [roomId, uid]);

  /** Atualiza o que os outros veem de mim (status, voz, microfone). */
  const updateMe = useCallback((patch: Partial<Omit<Member, "uid">>) => {
    if (!meta.current) return;
    const next = { ...meta.current, ...patch };
    if (next.status === meta.current.status && next.voice === meta.current.voice && next.muted === meta.current.muted) return;
    meta.current = next;
    void channel.current?.track(next);
  }, []);

  const signal = useCallback((s: Signal) => {
    void channel.current?.send({ type: "broadcast", event: "signal", payload: s });
  }, []);

  const announceClosed = useCallback(async () => {
    await channel.current?.send({ type: "broadcast", event: "closed", payload: {} });
  }, []);

  return { members, connected, updateMe, signal, announceClosed };
}
