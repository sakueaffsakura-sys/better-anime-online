import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Headphones, HeadphoneOff, LogOut, MessagesSquare, Mic, MicOff, PhoneOff, Power, UserPlus, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { appBridge } from "@/lib/appBridge";
import { useAuth } from "@/lib/auth";
import { animePath, recordHistory, setWatched, useLibrary } from "@/lib/library";
import { onPresencePing, setPresenceRoom } from "@/lib/presence";
import { closeRoom, expectedPosition, loadMessages, pauseRoomOnLeave, updateRoom, type Room, type RoomMessage, type RoomPatch } from "@/lib/rooms";
import { publicUsersQuery } from "@/lib/social";
import { useEpisodeStream } from "@/lib/useEpisodeStream";
import { InviteDialog } from "./InviteDialog";
import { RoomChat } from "./RoomChat";
import { RoomControls, roomEpisodeLabel } from "./RoomControls";
import { RoomPlayer } from "./RoomPlayer";
import { RoomTile, type TileUser } from "./RoomTile";
import { useRoomChannel, type Signal } from "./useRoomChannel";
import { useVoice } from "./useVoice";

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
    window.setTimeout(() => void ctx.close().catch(() => undefined), 400);
  } catch {
    // Sem som de aviso.
  }
}

const pill = "inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition max-sm:px-3";

/** A sala aberta: player sincronizado, quadros de quem está nela, chat escrito e de voz. */
export function RoomView({ initial, uid }: { initial: Room; uid: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [room, setRoom] = useState(initial);
  const [closed, setClosed] = useState(false);
  const [offset, setOffset] = useState(0);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(true);
  const [sound, setSound] = useState(true);
  const [confirmClose, setConfirmClose] = useState(false);
  const [mine, setMine] = useState({ playing: false, synced: true });
  const owner = room.owner_id === uid;
  const soundRef = useRef(sound);
  const voiceRef = useRef<((s: Signal) => Promise<void>) | null>(null);

  const channel = useRoomChannel(room.id, uid, {
    onRoom: (r) => setRoom(r),
    onMessage: (m) => {
      setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m].slice(-300)));
      if (m.user_id !== uid && soundRef.current) beep();
    },
    onSignal: (s) => void voiceRef.current?.(s),
    onClosed: () => setClosed(true),
  });
  const voice = useVoice(uid, channel.members, channel.signal, channel.updateMe);
  useEffect(() => {
    soundRef.current = sound;
    voiceRef.current = voice.onSignal;
  });

  // Marca a sala no aviso de online; a resposta diz se a sala ainda existe e a hora do servidor.
  useEffect(() => {
    setPresenceRoom(room.id);
    const off = onPresencePing((p) => {
      setOffset(p.now - Date.now());
      if (!p.ok) setClosed(true);
    });
    return () => {
      off();
      setPresenceRoom(null);
    };
  }, [room.id]);

  useEffect(() => {
    loadMessages(room.id)
      .then((list) => setMessages((now) => [...list, ...now.filter((m) => !list.some((x) => x.id === m.id))]))
      .catch(() => toast.error("Não foi possível carregar o chat."));
  }, [room.id]);

  // O que os outros veem de mim: assistindo, pausado ou fora da aba.
  const { updateMe } = channel;
  useEffect(() => {
    const update = () => updateMe({ status: document.visibilityState === "hidden" ? "away" : mine.playing ? "watching" : "paused" });
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [mine.playing, updateMe]);

  const ownerHere = channel.members.some((m) => m.uid === room.owner_id);
  const ids = useMemo(() => [...new Set([room.owner_id, ...channel.members.map((m) => m.uid)])], [room.owner_id, channel.members]);
  const people = useQuery(publicUsersQuery(ids));
  const userOf = (id: string): TileUser => {
    const u = people.data?.find((p) => p.id === id);
    return { id, name: u?.name ?? "…", avatar: u?.avatar_url ?? "", verified: u?.verified ?? false };
  };
  const ownerName = people.data?.find((p) => p.id === room.owner_id)?.name ?? "o dono";
  const failedNames = Object.entries(voice.states)
    .filter(([, st]) => st === "failed")
    .map(([id]) => people.data?.find((p) => p.id === id)?.name ?? "alguém");

  // Som bloqueado pelo navegador: o primeiro toque em qualquer lugar da página libera.
  const { needsTap, unlock } = voice;
  useEffect(() => {
    if (!needsTap) return;
    const onTap = () => unlock();
    document.addEventListener("pointerdown", onTap, { once: true });
    return () => document.removeEventListener("pointerdown", onTap);
  }, [needsTap, unlock]);

  const s = useEpisodeStream(room.anime_id, room.episode_id, room.language);

  // "Continuar assistindo" de quem está na sala (cada um na sua lista), como na página do episódio.
  const { update: updateLib } = useLibrary();
  const { session } = useAuth();
  const path = animePath(room.anime_id);
  const onProgress = useCallback(
    (position: number, duration: number) => {
      if (!s.title) return;
      const done = duration > 0 && position / duration >= 0.9;
      updateLib((l) => ({
        ...recordHistory(l, {
          ref: { path, title: s.title, image: s.poster || room.poster },
          season: s.season,
          episode: s.number,
          episodeId: room.episode_id,
          episodeTitle: s.current?.title ?? "",
          language: s.stream?.label ?? room.language,
          position,
          duration,
          time: Date.now(),
          hidden: false,
        }),
        ...(done ? setWatched(l, path, s.season, [s.number], true) : {}),
      }));
    },
    [updateLib, path, s.title, s.poster, s.season, s.number, s.current?.title, s.stream?.label, room.poster, room.episode_id, room.language],
  );

  // Dono saindo (outra página ou fechando a aba): a sala pausa no ponto em que ele parou.
  const timeRef = useRef(0);
  const leaveRef = useRef({ owner, playing: false, token: "", closed: false });
  useEffect(() => {
    leaveRef.current = { owner, playing: mine.playing, token: session?.access_token ?? "", closed };
  });
  useEffect(() => {
    const leave = () => {
      const l = leaveRef.current;
      if (l.owner && l.playing && !l.closed && l.token && timeRef.current > 0) pauseRoomOnLeave(room.id, timeRef.current, l.token);
    };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [room.id]);
  const control = useCallback(
    (patch: RoomPatch) => {
      if (!owner) return;
      updateRoom(room.id, patch)
        .then((r) => r && setRoom(r))
        .catch((e) => toast.error(e instanceof Error ? e.message : "Não foi possível atualizar a sala."));
    },
    [owner, room.id],
  );

  const [inviting, setInviting] = useState(false);
  const hereIds = useMemo(() => new Set(channel.members.map((m) => m.uid)), [channel.members]);
  const invite = async () => {
    const url = `${window.location.origin}/sala/${room.id}`;
    const text = `Vem assistir ${room.anime_title} comigo no Better Anime!`;
    try {
      const app = appBridge();
      if (app?.share) app.share(text, url);
      else if (navigator.share && window.matchMedia("(pointer: coarse)").matches) await navigator.share({ title: room.title || text, text, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link da sala copiado. Mande para seus amigos!");
      }
    } catch {
      toast.message(url);
    }
  };

  const close = async () => {
    try {
      await channel.announceClosed();
      await closeRoom(room.id);
      await qc.invalidateQueries({ queryKey: ["rooms"] });
      toast.success("Sala encerrada. O chat foi apagado.");
      void navigate({ to: "/salas" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível encerrar a sala.");
    }
  };

  if (closed) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <Power className="h-12 w-12 text-white/50" />
        <h1 className="mt-4 text-2xl font-bold">Esta sala foi encerrada</h1>
        <p className="mt-2 text-white/60">O dono fechou a sala ou ficou mais de 12 horas fora. O chat foi apagado junto.</p>
        <Link to="/salas" className="mt-6 rounded-full bg-[var(--ba)] px-6 py-3 font-semibold hover:bg-[var(--ba-hover)]">Ver outras salas</Link>
      </div>
    );
  }

  const status = owner
    ? { text: "Você controla", cls: "bg-[var(--ba-soft)] text-[var(--ba-text)]" }
    : !ownerHere
      ? { text: "Dono fora da sala", cls: "bg-amber-500/15 text-amber-300" }
      : mine.synced
        ? { text: "Sincronizado", cls: "bg-emerald-500/15 text-emerald-300" }
        : { text: "Sincronizando…", cls: "bg-white/10 text-white/70" };
  const count = channel.members.length;
  const others = channel.members.filter((m) => m.uid !== room.owner_id);
  const ownerMeta = channel.members.find((m) => m.uid === room.owner_id);
  const embedOnly = s.stream?.kind === "embed";
  const label = room.episode_label || (s.current ? roomEpisodeLabel(s.current, s.movie) : "");

  return (
    <div className="mx-auto max-w-[1600px] px-3 pb-6 pt-4 sm:px-5">
      <header className="flex flex-wrap items-start gap-3">
        <Link to="/salas" aria-label="Voltar para as salas" className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10 hover:bg-white/15">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-[20px] font-bold leading-tight sm:text-[24px]">{room.title || `Assistindo ${room.anime_title}`}</h1>
          <p className="mt-0.5 truncate text-[13.5px] text-white/55">
            <Link to="/anime/$id" params={{ id: room.anime_id }} className="hover:text-white">{room.anime_title}</Link>
            {label ? ` · ${label}` : ""}
            {room.language ? ` · ${room.language}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full max-sm:pl-[52px]">
          <span className={`rounded-full px-3.5 py-2 text-[13px] font-semibold ${status.cls}`}>{status.text}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3.5 py-2 text-[13px] ring-1 ring-white/10">
            <Users className="h-4 w-4" /> {count} {count === 1 ? "pessoa" : "pessoas"}
          </span>
        </div>
      </header>

      {owner && s.anime.data && (
        <div className="mt-4">
          <RoomControls
            episodes={s.ordered}
            currentId={room.episode_id}
            movie={s.movie}
            choices={s.choices}
            language={s.stream?.label ?? room.language}
            isPublic={room.is_public}
            onEpisode={(e) => control({ episode_id: e.id, episode_label: roomEpisodeLabel(e, s.movie), position: 0, playing: false })}
            onLanguage={(l) => control({ language: l, position: expectedPosition(room, Date.now() + offset) })}
            onPublic={(v) => control({ is_public: v })}
          />
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 lg:h-[calc(100dvh-310px)] lg:min-h-[420px] lg:flex-row">
        <section aria-label="Vídeo da sala" className="relative aspect-video min-w-0 overflow-hidden rounded-2xl bg-black ring-1 ring-white/10 lg:aspect-auto lg:flex-[1.7]">
          <span className={`absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[12.5px] font-semibold backdrop-blur ${mine.playing ? "text-emerald-300" : "text-amber-300"}`}>
            <span className={`h-2 w-2 rounded-full ${mine.playing ? "bg-emerald-400" : "bg-amber-400"}`} /> {mine.playing ? "Tocando" : "Pausado"}
          </span>
          {s.waiting || (s.stream && !s.sourcesReady) ? (
            <div className="h-full w-full animate-pulse bg-white/5" />
          ) : embedOnly ? (
            <p className="flex h-full items-center justify-center px-6 text-center text-white/70">
              Este episódio só tem um player externo, que não dá para sincronizar. {owner ? "Escolha outro idioma ou episódio acima." : "Peça para o dono trocar de idioma ou episódio."}
            </p>
          ) : s.pcloudFailed || !s.stream ? (
            <p className="flex h-full items-center justify-center px-6 text-center text-white/70">Este episódio está indisponível no momento.</p>
          ) : (
            <RoomPlayer
              key={`${room.episode_id}:${s.stream.url}`}
              sources={s.sources}
              room={room}
              controller={owner}
              ownerHere={ownerHere}
              ownerName={ownerName}
              clockOffset={offset}
              poster={room.backdrop || s.anime.data?.hero.backdrop_src || ""}
              onControl={control}
              onStatus={setMine}
              timeRef={timeRef}
              onProgress={onProgress}
            />
          )}
        </section>

        <section aria-label="Quem está na sala" className="no-scrollbar flex gap-3 overflow-x-auto lg:w-[270px] lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden">
          <div className="w-[200px] shrink-0 lg:w-auto">
            <RoomTile user={userOf(room.owner_id)} owner here={ownerHere} status={ownerMeta?.status ?? "paused"} voice={ownerMeta?.voice ?? false} muted={ownerMeta?.muted ?? false} speaking={voice.speaking.has(room.owner_id)} me={owner} link={owner ? undefined : voice.states[room.owner_id]} />
          </div>
          {others.map((m) => (
            <div key={m.uid} className="w-[200px] shrink-0 lg:w-auto">
              <RoomTile user={userOf(m.uid)} owner={false} here status={m.status} voice={m.voice} muted={m.muted} speaking={voice.speaking.has(m.uid)} me={m.uid === uid} link={m.uid === uid ? undefined : voice.states[m.uid]} />
            </div>
          ))}
        </section>

        {chatOpen && (
          <aside className="h-[460px] lg:h-auto lg:w-[340px] lg:shrink-0">
            <RoomChat roomId={room.id} me={uid} messages={messages} sound={sound} onSound={() => setSound((v) => !v)} onClose={() => setChatOpen(false)} />
          </aside>
        )}
      </div>

      {voice.needsTap && (
        <button type="button" onClick={voice.unlock} className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-[14px] font-semibold hover:bg-emerald-500">
          <Headphones className="h-4 w-4" /> Toque aqui para ouvir a voz da sala
        </button>
      )}
      {voice.error && <p className="mt-3 text-center text-[13.5px] text-red-300">{voice.error}</p>}
      {failedNames.length > 0 && (
        <p className="mt-3 text-center text-[13.5px] text-amber-300">
          A voz não conectou com {failedNames.join(", ")}.{" "}
          {voice.turn ? "Tentando de novo… Se continuar, peça para a pessoa sair e entrar na sala." : "A rede de alguém está bloqueando a ligação direta (comum em 4G). O admin pode ligar o TURN em Painel > Chaves para resolver."}
        </p>
      )}

      <nav aria-label="Ações da sala" className="sticky bottom-3 z-40 mt-4 flex justify-center">
        <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full bg-[#15161d]/95 p-1.5 shadow-2xl ring-1 ring-white/10 backdrop-blur sm:gap-2">
          <span className={`${pill} bg-white/5 max-sm:hidden`}><Users className="h-4 w-4" /> {count}</span>
          <button type="button" onClick={() => setChatOpen((v) => !v)} aria-label="Chat" aria-pressed={chatOpen} className={`${pill} ${chatOpen ? "bg-[var(--ba-soft)] text-[var(--ba-text)]" : "bg-white/5 hover:bg-white/15"}`}>
            <MessagesSquare className="h-4 w-4" /> <span className="max-sm:hidden">Chat</span>
          </button>
          <button type="button" onClick={voice.toggleDeafen} aria-label={voice.deafened ? "Ouvir a voz da sala" : "Não ouvir a voz da sala"} aria-pressed={voice.deafened} title={voice.deafened ? "Você não está ouvindo a voz da sala" : "Ouvindo a voz da sala"} className={`${pill} px-3 ${voice.deafened ? "bg-red-500/80" : "bg-white/5 hover:bg-white/15"}`}>
            {voice.deafened ? <HeadphoneOff className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
          </button>
          {voice.joined ? (
            <>
              <button type="button" onClick={voice.toggleMute} aria-label={voice.muted ? "Ligar microfone" : "Desligar microfone"} aria-pressed={voice.muted} className={`${pill} ${voice.muted ? "bg-red-500/80" : "bg-emerald-500/20 text-emerald-200"}`}>
                {voice.muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />} <span className="max-sm:hidden">{voice.muted ? "Mudo" : "Falando"}</span>
              </button>
              <button type="button" onClick={voice.leave} aria-label="Desligar o microfone e parar de falar" className={`${pill} bg-white/5 hover:bg-white/15`}>
                <PhoneOff className="h-4 w-4" /> <span className="max-sm:hidden">Parar de falar</span>
              </button>
            </>
          ) : (
            <button type="button" onClick={() => void voice.join()} aria-label="Ligar microfone para falar" title="Todos na sala já ouvem quem está falando. Ligue o microfone para falar também." className={`${pill} bg-white/5 hover:bg-white/15`}>
              <Mic className="h-4 w-4" /> <span className="max-sm:hidden">Falar</span>
            </button>
          )}
          <button type="button" onClick={() => setInviting(true)} aria-label="Convidar" className={`${pill} bg-white/5 hover:bg-white/15`}>
            <UserPlus className="h-4 w-4" /> <span className="max-sm:hidden">Convidar</span>
          </button>
          {owner ? (
            <button type="button" onClick={() => setConfirmClose(true)} aria-label="Encerrar a sala" className={`${pill} bg-red-600 hover:bg-red-500`}>
              <Power className="h-4 w-4" /> <span className="max-sm:hidden">Encerrar</span>
            </button>
          ) : (
            <Link to="/salas" aria-label="Sair da sala" className={`${pill} bg-red-600 hover:bg-red-500`}>
              <LogOut className="h-4 w-4" /> <span className="max-sm:hidden">Sair</span>
            </Link>
          )}
        </div>
      </nav>

      <InviteDialog open={inviting} onOpenChange={setInviting} roomId={room.id} here={hereIds} onShare={() => void invite()} />
      <Dialog open={confirmClose} onOpenChange={setConfirmClose}>
        <DialogContent className="max-w-sm border-[var(--line)] bg-[var(--surface-2)] text-white">
          <DialogHeader>
            <DialogTitle>Encerrar a sala?</DialogTitle>
            <DialogDescription className="text-white/60">Todos saem da sala e o chat é apagado. Se você só sair, a sala continua aberta por até 12 horas.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Link to="/salas" className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Só sair</Link>
            <button type="button" onClick={() => setConfirmClose(false)} className="rounded-full px-4 py-2 text-sm hover:bg-white/10">Cancelar</button>
            <button type="button" onClick={() => void close()} className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold hover:bg-red-500">Encerrar</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
