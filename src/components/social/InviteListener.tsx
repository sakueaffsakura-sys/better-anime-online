import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const InviteSchema = z.object({ id: z.number(), about: z.string(), message: z.string(), link: z.string(), created_at: z.string() });
const FRESH_MS = 3 * 3_600_000; // convite com mais de 3 horas não aparece

/** Avisos de "te chamou para assistir junto": aparecem no canto com o botão Entrar (no app, quem mostra é o app). */
export function InviteListener({ disabled }: { disabled: boolean }) {
  const { session } = useAuth();
  const uid = session?.user.id;
  const navigate = useNavigate();
  useEffect(() => {
    if (!uid || disabled) return;
    const key = `ba-invite-last-${uid}`;
    let stop = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      let last = 0;
      try { last = Number(localStorage.getItem(key) || 0); } catch { /* sem armazenamento */ }
      const { data } = await supabase().from("notifications").select("id,about,message,link,created_at")
        .eq("kind", "sala").eq("user_id", uid).gt("id", last).order("id").limit(10);
      if (stop || !data?.length) return;
      const list = z.array(InviteSchema).catch([]).parse(data);
      const max = Math.max(last, ...list.map((n) => n.id));
      try { localStorage.setItem(key, String(max)); } catch { /* sem armazenamento */ }
      const now = Date.now();
      for (const n of list) {
        const room = /^\/sala\/([0-9a-f-]{36})$/.exec(n.link)?.[1];
        if (!room || now - Date.parse(n.created_at) > FRESH_MS) continue;
        toast(n.about, {
          description: n.message, duration: 30_000,
          action: { label: "Entrar", onClick: () => void navigate({ to: "/sala/$roomId", params: { roomId: room } }) },
        });
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 30_000);
    return () => { stop = true; window.clearInterval(timer); };
  }, [uid, disabled, navigate]);
  return null;
}
