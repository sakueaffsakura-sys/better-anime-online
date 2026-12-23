import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import type { Member, Signal } from "./useRoomChannel";

// Chat de voz da sala (WebRTC). Todo mundo na sala ouve quem está falando; para falar, a pessoa liga o
// microfone. O canal da sala leva só os sinais de conexão; o áudio vai de navegador para navegador ou,
// quando a rede bloqueia a ligação direta (comum entre 4G e Wi-Fi), pelo TURN da Cloudflare.

const STUN: RTCIceServer[] = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
const MAX_VOICE = 8;
const RETRIES = 3;

export type PeerState = "connecting" | "connected" | "failed";
type Peer = { pc: RTCPeerConnection; audio: HTMLAudioElement; stream: MediaStream | null; pending: RTCIceCandidateInit[]; sid: string; sig: string };

const IceSchema = z.object({
  iceServers: z.array(z.object({ urls: z.union([z.string(), z.array(z.string())]), username: z.string().optional(), credential: z.string().optional() })).catch([]),
  turn: z.boolean().catch(false),
});
const DescSchema = z.object({ type: z.enum(["offer", "answer"]), sdp: z.string() });
const CandSchema = z.object({ candidate: z.string(), sdpMid: z.string().nullish(), sdpMLineIndex: z.number().nullish() });
const SignalData = z.object({ sid: z.string().catch(""), sig: z.string().catch(""), desc: DescSchema.optional().catch(undefined), cand: CandSchema.optional().catch(undefined) });

// Servidores de voz: pedidos uma vez e guardados por 1 h.
let iceCache: { at: number; servers: RTCIceServer[]; turn: boolean } | null = null;
async function iceServers() {
  if (iceCache && Date.now() - iceCache.at < 60 * 60 * 1000) return iceCache;
  try {
    const { data } = await supabase().functions.invoke("turn-credentials", { method: "POST", body: {} });
    const parsed = IceSchema.safeParse(data);
    const servers: RTCIceServer[] = parsed.success
      ? parsed.data.iceServers.map((x) => ({ urls: x.urls, ...(x.username ? { username: x.username } : {}), ...(x.credential ? { credential: x.credential } : {}) }))
      : [];
    iceCache = { at: Date.now(), servers: servers.length ? servers : STUN, turn: parsed.success && parsed.data.turn };
  } catch {
    iceCache = { at: Date.now(), servers: STUN, turn: false };
  }
  return iceCache;
}

const dataOf = (v: unknown) => {
  const r = SignalData.safeParse(v);
  return r.success ? r.data : { sid: "", sig: "", desc: undefined, cand: undefined };
};
const candInit = (c: z.infer<typeof CandSchema>): RTCIceCandidateInit => ({ candidate: c.candidate, sdpMid: c.sdpMid ?? null, sdpMLineIndex: c.sdpMLineIndex ?? null });

export function useVoice(uid: string | undefined, members: Member[], signal: (s: Signal) => void, updateMe: (p: { voice?: boolean; muted?: boolean }) => void) {
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [speaking, setSpeaking] = useState<Set<string>>(new Set());
  const [states, setStates] = useState<Record<string, PeerState>>({});
  const [needsTap, setNeedsTap] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [turn, setTurn] = useState(false);
  const local = useRef<MediaStream | null>(null);
  const peers = useRef(new Map<string, Peer>());
  const ice = useRef<RTCConfiguration>({ iceServers: STUN });
  const ctx = useRef<AudioContext | null>(null);
  const meters = useRef(new Map<string, AnalyserNode>());
  const deafRef = useRef(false);
  const tries = useRef(new Map<string, number>());

  useEffect(() => {
    let alive = true;
    void iceServers().then((c) => {
      if (!alive) return;
      ice.current = { iceServers: c.servers };
      setTurn(c.turn);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const setState = useCallback((id: string, s: PeerState | null) => {
    setStates((old) => {
      if (s === null) {
        if (!(id in old)) return old;
        const next = { ...old };
        delete next[id];
        return next;
      }
      return old[id] === s ? old : { ...old, [id]: s };
    });
  }, []);

  const meter = useCallback((id: string, stream: MediaStream) => {
    try {
      ctx.current ??= new AudioContext();
      const node = ctx.current.createAnalyser();
      node.fftSize = 512;
      ctx.current.createMediaStreamSource(stream).connect(node);
      meters.current.set(id, node);
    } catch {
      // Sem medidor de volume: a voz funciona, só não acende o quadro de quem fala.
    }
  }, []);

  const drop = useCallback(
    (id: string) => {
      const p = peers.current.get(id);
      if (!p) return;
      p.pc.onconnectionstatechange = null;
      p.pc.close();
      p.audio.srcObject = null;
      p.audio.remove();
      peers.current.delete(id);
      meters.current.delete(id);
      setState(id, null);
    },
    [setState],
  );

  const playAudio = useCallback((audio: HTMLAudioElement) => {
    audio.play().catch(() => setNeedsTap(true));
  }, []);

  /** O navegador bloqueou o som até a pessoa tocar na página: toca todas as vozes de novo. */
  const unlock = useCallback(() => {
    void ctx.current?.resume().catch(() => undefined);
    const plays = [...peers.current.values()].filter((p) => p.audio.srcObject).map((p) => p.audio.play());
    setNeedsTap(false);
    void Promise.all(plays).catch(() => setNeedsTap(true));
  }, []);

  const callRef = useRef<(id: string, sig: string) => Promise<void>>(async () => undefined);

  const peerFor = useCallback(
    (id: string, sid: string, sig: string, offerer: boolean) => {
      const pc = new RTCPeerConnection(ice.current);
      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.muted = deafRef.current;
      audio.setAttribute("playsinline", "");
      document.body.append(audio);
      const peer: Peer = { pc, audio, stream: null, pending: [], sid, sig };
      const mic = local.current;
      if (mic) for (const track of mic.getTracks()) pc.addTrack(track, mic);
      // Sem microfone, quem chama pede só para receber o áudio do outro.
      else if (offerer) pc.addTransceiver("audio", { direction: "recvonly" });
      pc.onicecandidate = (e) => {
        if (e.candidate && uid) signal({ from: uid, to: id, kind: "ice", data: { sid, cand: e.candidate.toJSON() } });
      };
      pc.ontrack = (e) => {
        const stream = e.streams[0] ?? new MediaStream([e.track]);
        if (peer.stream === stream) return;
        peer.stream = stream;
        audio.srcObject = stream;
        playAudio(audio);
        meter(id, stream);
      };
      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === "connected") {
          tries.current.delete(id);
          setState(id, "connected");
        } else if (st === "failed") {
          setState(id, "failed");
          // Quem chamou tenta de novo (até 3 vezes), com rotas de rede novas.
          if (offerer) {
            const n = (tries.current.get(id) ?? 0) + 1;
            tries.current.set(id, n);
            if (n <= RETRIES) window.setTimeout(() => void callRef.current(id, sig), 1500 * n);
          }
        } else if (st === "connecting" || st === "new") {
          setState(id, "connecting");
        }
      };
      peers.current.set(id, peer);
      setState(id, "connecting");
      return peer;
    },
    [uid, signal, meter, playAudio, setState],
  );

  const call = useCallback(
    async (id: string, sig: string) => {
      if (!uid) return;
      drop(id);
      const sid = Math.random().toString(36).slice(2);
      const p = peerFor(id, sid, sig, true);
      try {
        const offer = await p.pc.createOffer();
        await p.pc.setLocalDescription(offer);
        if (peers.current.get(id) !== p) return;
        signal({ from: uid, to: id, kind: "offer", data: { sid, sig, desc: p.pc.localDescription?.toJSON() } });
      } catch {
        drop(id);
      }
    },
    [uid, drop, peerFor, signal],
  );
  useEffect(() => {
    callRef.current = call;
  }, [call]);

  /** Sinais que chegam de outra pessoa (oferta, resposta, rotas de rede, saída). */
  const onSignal = useCallback(
    async (s: Signal) => {
      if (!uid) return;
      if (s.kind === "bye") {
        drop(s.from);
        return;
      }
      const { sid, sig, desc, cand } = dataOf(s.data);
      try {
        if (s.kind === "offer") {
          if (!desc) return;
          drop(s.from);
          const p = peerFor(s.from, sid, sig, false);
          await p.pc.setRemoteDescription(desc);
          for (const c of p.pending.splice(0)) await p.pc.addIceCandidate(c).catch(() => undefined);
          const answer = await p.pc.createAnswer();
          await p.pc.setLocalDescription(answer);
          signal({ from: uid, to: s.from, kind: "answer", data: { sid, desc: p.pc.localDescription?.toJSON() } });
          return;
        }
        const p = peers.current.get(s.from);
        if (!p || p.sid !== sid) return; // sinal de uma ligação antiga
        if (s.kind === "answer") {
          if (desc && p.pc.signalingState === "have-local-offer") {
            await p.pc.setRemoteDescription(desc);
            for (const c of p.pending.splice(0)) await p.pc.addIceCandidate(c).catch(() => undefined);
          }
        } else if (s.kind === "ice") {
          if (!cand) return;
          if (p.pc.remoteDescription) await p.pc.addIceCandidate(candInit(cand)).catch(() => undefined);
          else p.pending.push(candInit(cand));
        }
      } catch {
        // Ligação que não deu certo: quem chamou tenta de novo pelo estado "failed".
      }
    },
    [uid, peerFor, signal, drop],
  );

  // Quem precisa de ligação: cada par em que pelo menos um está falando. Quem tem o id menor chama;
  // quando alguém liga ou desliga o microfone, a ligação daquele par é refeita.
  const others = members
    .filter((m) => m.uid !== uid)
    .map((m) => `${m.uid}:${m.voice ? 1 : 0}`)
    .toSorted()
    .join(",");
  useEffect(() => {
    if (!uid || !ready) return;
    const want = new Map<string, string>();
    for (const part of others ? others.split(",") : []) {
      const [id = "", v] = part.split(":");
      const theirs = v === "1";
      if (joined || theirs) want.set(id, uid < id ? `${joined ? 1 : 0}${theirs ? 1 : 0}` : `${theirs ? 1 : 0}${joined ? 1 : 0}`);
    }
    for (const id of peers.current.keys()) if (!want.has(id)) drop(id);
    for (const [id, sig] of want) {
      if (uid >= id) continue;
      const p = peers.current.get(id);
      if (!p || p.sig !== sig) {
        tries.current.delete(id);
        void call(id, sig);
      }
    }
  }, [uid, ready, joined, others, call, drop]);

  // Quem está falando: mede o volume de cada voz a cada 150 ms.
  const listening = Object.keys(states).length > 0 || joined;
  useEffect(() => {
    if (!listening) return;
    const buf = new Uint8Array(256);
    const timer = window.setInterval(() => {
      const now = new Set<string>();
      for (const [id, node] of meters.current) {
        node.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += (v - 128) * (v - 128);
        if (Math.sqrt(sum / buf.length) > 6 && !(id === uid && muted)) now.add(id);
      }
      setSpeaking((old) => (old.size === now.size && [...now].every((x) => old.has(x)) ? old : now));
    }, 150);
    return () => window.clearInterval(timer);
  }, [listening, uid, muted]);

  const join = useCallback(async () => {
    if (!uid) return;
    setError("");
    if (members.filter((m) => m.voice).length >= MAX_VOICE) {
      setError(`Até ${MAX_VOICE} pessoas podem falar ao mesmo tempo. Todos na sala continuam ouvindo.`);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      local.current = stream;
      meter(uid, stream);
      unlock();
      setMuted(false);
      setJoined(true);
      updateMe({ voice: true, muted: false });
    } catch {
      setError("Não deu para usar o microfone. Permita o microfone para este site (no cadeado ao lado do endereço) e tente de novo.");
    }
  }, [uid, members, meter, unlock, updateMe]);

  const leave = useCallback(() => {
    for (const t of local.current?.getTracks() ?? []) t.stop();
    local.current = null;
    if (uid) meters.current.delete(uid);
    setJoined(false);
    updateMe({ voice: false, muted: false });
  }, [uid, updateMe]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    for (const t of local.current?.getAudioTracks() ?? []) t.enabled = !next;
    setMuted(next);
    updateMe({ muted: next });
  }, [muted, updateMe]);

  const toggleDeafen = useCallback(() => {
    const next = !deafRef.current;
    deafRef.current = next;
    for (const p of peers.current.values()) p.audio.muted = next;
    setDeafened(next);
    if (!next) unlock();
  }, [unlock]);

  // Ao sair da página: desliga tudo.
  useEffect(
    () => () => {
      for (const p of peers.current.values()) {
        p.pc.close();
        p.audio.remove();
      }
      peers.current.clear();
      for (const t of local.current?.getTracks() ?? []) t.stop();
      void ctx.current?.close().catch(() => undefined);
    },
    [],
  );

  return { joined, muted, deafened, speaking, states, needsTap, error, turn, join, leave, toggleMute, toggleDeafen, unlock, onSignal };
}
