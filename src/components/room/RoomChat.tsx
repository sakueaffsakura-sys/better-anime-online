import { Link } from "@tanstack/react-router";
import { MessagesSquare, Send, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/social/UserAvatar";
import { UserName } from "@/components/social/VerifiedBadge";
import { sendMessage, tsMs, type RoomMessage } from "@/lib/rooms";

const hour = (iso: string) => new Date(tsMs(iso)).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** Chat escrito da sala. As mensagens somem quando a sala é encerrada. */
export function RoomChat({ roomId, me, messages, sound, onSound, onClose }: { roomId: string; me: string; messages: RoomMessage[]; sound: boolean; onSound: () => void; onClose?: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  useEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    try {
      await sendMessage(roomId, body);
      setText("");
      stick.current = true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível enviar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-[#1b1c24] ring-1 ring-white/10">
      <header className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <MessagesSquare className="h-5 w-5 text-white/80" />
        <h2 className="flex-1 font-bold">Chat da sala</h2>
        <button type="button" onClick={onSound} aria-label={sound ? "Desligar som das mensagens" : "Ligar som das mensagens"} title={sound ? "Som das mensagens ligado" : "Som das mensagens desligado"} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 hover:bg-white/15">
          {sound ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
        </button>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fechar chat" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 hover:bg-white/15">
            <X className="h-[18px] w-[18px]" />
          </button>
        )}
      </header>
      <div
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <MessagesSquare className="h-12 w-12 text-white/50" strokeWidth={1.5} />
            <p className="mt-3 text-[17px] font-bold">Seja o primeiro a mandar uma mensagem!</p>
            <p className="mt-1 text-[13.5px] text-white/60">Cumprimente os outros e aproveitem o anime juntos.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className={`flex gap-2.5 rounded-xl px-2 py-1.5 ${m.user_id === me ? "bg-[var(--ba-soft)]" : ""}`}>
                <Link to="/u/$id" params={{ id: m.user_id }} className="shrink-0">
                  <UserAvatar id={m.user_id} name={m.author_name} url={m.author_avatar} size={32} />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2 text-[13.5px]">
                    <Link to="/u/$id" params={{ id: m.user_id }} className="min-w-0 font-semibold hover:underline">
                      <UserName name={m.author_name || "Usuário"} verified={m.author_verified} size={14} />
                    </Link>
                    <span className="shrink-0 text-[11.5px] text-white/45">{hour(m.created_at)}</span>
                  </p>
                  <p className="whitespace-pre-wrap break-words text-[14px] text-white/85">{m.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex gap-2 border-t border-white/10 p-3"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Escreva sua mensagem…"
          aria-label="Mensagem"
          className="h-11 min-w-0 flex-1 rounded-xl bg-white/5 px-3 text-[14px] outline-none ring-1 ring-white/10 placeholder:text-white/40 focus:ring-[var(--ba-hover)]"
        />
        <button type="submit" disabled={!text.trim() || busy} aria-label="Enviar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ba)] hover:bg-[var(--ba-hover)] disabled:opacity-50">
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
