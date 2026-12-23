import { useEffect } from "react";
import { useAuth } from "./auth";
import { tsMs } from "./rooms";
import { supabase } from "./supabase";

// "Estou online": com o site aberto e à vista, avisa o banco a cada 45 s (amigos veem a bolinha verde).
// Dentro de uma sala, o aviso leva a sala junto; o dono da sala marca que está presente.

type Ping = { ok: boolean; now: number };
const listeners = new Set<(p: Ping) => void>();
let room: string | null = null;
let poke: (() => void) | null = null;

/** Entra (id) ou sai (null) da sala no aviso de online. Avisa na hora. */
export function setPresenceRoom(id: string | null) {
  room = id;
  poke?.();
}

/** Recebe cada resposta do aviso: se a sala ainda existe e a hora do servidor. */
export function onPresencePing(cb: (p: Ping) => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

async function ping() {
  const { data, error } = await supabase().rpc("touch_presence", { p_room: room });
  if (error || !data || typeof data !== "object") return;
  const ok = "ok" in data ? data.ok !== false : true;
  const now = "now" in data && typeof data.now === "string" ? tsMs(data.now) : Date.now();
  for (const cb of listeners) cb({ ok, now });
}

/** Fica no topo do site: mantém a conta "online" enquanto a aba está aberta. */
export function useOnlineHeartbeat() {
  const { session } = useAuth();
  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    const beat = () => {
      if (document.visibilityState === "visible" || room) void ping();
    };
    poke = beat;
    beat();
    const timer = window.setInterval(beat, 45_000);
    const onVisible = () => document.visibilityState === "visible" && beat();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      poke = null;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [uid]);
}
