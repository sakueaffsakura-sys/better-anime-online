import { useCallback, useEffect, useRef, useState } from "react";
import type { Member, Signal } from "./useRoomChannel";

// Chat de voz da sala: cada pessoa na voz se liga direto às outras (WebRTC). O canal da sala
// leva só os sinais de conexão; o áudio vai de navegador para navegador.

const ICE: RTCConfiguration = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] };
const MAX_VOICE = 8;

type Peer = { pc: RTCPeerConnection; audio: HTMLAudioElement; stream: MediaStream | null; pending: RTCIceCandidateInit[] };

const isDescription = (v: unknown): v is RTCSessionDescriptionInit =>
  typeof v === "object" && v !== null && "type" in v && "sdp" in v && typeof v.sdp === "string";
const isCandidate = (v: unknown): v is RTCIceCandidateInit => typeof v === "object" && v !== null && "candidate" in v;

export function useVoice(uid: string | undefined, members: Member[], signal: (s: Signal) => void, updateMe: (p: { voice?: boolean; muted?: boolean }) => void) {
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [speaking, setSpeaking] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const local = useRef<MediaStream | null>(null);
  const peers = useRef(new Map<string, Peer>());
  const ctx = useRef<AudioContext | null>(null);
  const meters = useRef(new Map<string, AnalyserNode>());
  const deafRef = useRef(false);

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

  const drop = useCallback((id: string) => {
    const p = peers.current.get(id);
    if (!p) return;
    p.pc.close();
    p.audio.srcObject = null;
    p.audio.remove();
    peers.current.delete(id);
    meters.current.delete(id);
  }, []);

  const peerFor = useCallback(
    (id: string) => {
      const found = peers.current.get(id);
      if (found) return found;
      const pc = new RTCPeerConnection(ICE);
      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.muted = deafRef.current;
      document.body.append(audio);
      const peer: Peer = { pc, audio, stream: null, pending: [] };
      for (const track of local.current?.getTracks() ?? []) if (local.current) pc.addTrack(track, local.current);
      pc.onicecandidate = (e) => {
        if (e.candidate && uid) signal({ from: uid, to: id, kind: "ice", data: e.candidate.toJSON() });
      };
      pc.ontrack = (e) => {
        const [stream] = e.streams;
        if (!stream || peer.stream === stream) return;
        peer.stream = stream;
        audio.srcObject = stream;
        void audio.play().catch(() => undefined);
        meter(id, stream);
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") drop(id);
      };
      peers.current.set(id, peer);
      return peer;
    },
    [uid, signal, meter, drop],
  );

  const call = useCallback(
    async (id: string) => {
      if (!uid) return;
      const p = peerFor(id);
      const offer = await p.pc.createOffer();
      await p.pc.setLocalDescription(offer);
      signal({ from: uid, to: id, kind: "offer", data: p.pc.localDescription?.toJSON() });
    },
    [uid, peerFor, signal],
  );

  /** Sinais que chegam de outra pessoa (oferta, resposta, rotas de rede, saída). */
  const onSignal = useCallback(
    async (s: Signal) => {
      if (!uid || !local.current) return;
      if (s.kind === "bye") return drop(s.from);
      if (s.kind === "offer" && isDescription(s.data)) {
        drop(s.from);
        const p = peerFor(s.from);
        await p.pc.setRemoteDescription(s.data);
        for (const c of p.pending.splice(0)) await p.pc.addIceCandidate(c).catch(() => undefined);
        const answer = await p.pc.createAnswer();
        await p.pc.setLocalDescription(answer);
        signal({ from: uid, to: s.from, kind: "answer", data: p.pc.localDescription?.toJSON() });
        return;
      }
      const p = peers.current.get(s.from);
      if (!p) return;
      if (s.kind === "answer" && isDescription(s.data) && p.pc.signalingState === "have-local-offer") {
        await p.pc.setRemoteDescription(s.data);
        for (const c of p.pending.splice(0)) await p.pc.addIceCandidate(c).catch(() => undefined);
      } else if (s.kind === "ice" && isCandidate(s.data)) {
        if (p.pc.remoteDescription) await p.pc.addIceCandidate(s.data).catch(() => undefined);
        else p.pending.push(s.data);
      }
    },
    [uid, peerFor, signal, drop],
  );

  // Liga com quem está na voz: quem tem o id menor faz a chamada (evita as duas pontas ligarem ao mesmo tempo).
  const inVoice = members.filter((m) => m.voice && m.uid !== uid).map((m) => m.uid);
  const key = inVoice.toSorted().join(",");
  useEffect(() => {
    if (!joined || !uid) return;
    const want = new Set(key ? key.split(",") : []);
    for (const id of peers.current.keys()) if (!want.has(id)) drop(id);
    for (const id of want) {
      if (!peers.current.has(id) && uid < id) void call(id).catch(() => drop(id));
    }
  }, [joined, uid, key, call, drop]);

  // Quem está falando: mede o volume de cada voz a cada 150 ms.
  useEffect(() => {
    if (!joined) return;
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
  }, [joined, uid, muted]);

  const join = useCallback(async () => {
    if (!uid) return;
    setError("");
    if (members.filter((m) => m.voice).length >= MAX_VOICE) {
      setError(`A voz da sala aceita até ${MAX_VOICE} pessoas.`);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      local.current = stream;
      meter(uid, stream);
      await ctx.current?.resume().catch(() => undefined);
      setMuted(false);
      setJoined(true);
      updateMe({ voice: true, muted: false });
    } catch {
      setError("Não deu para usar o microfone. Permita o microfone para este site e tente de novo.");
    }
  }, [uid, members, meter, updateMe]);

  const leave = useCallback(() => {
    for (const id of peers.current.keys()) {
      if (uid) signal({ from: uid, to: id, kind: "bye", data: null });
      drop(id);
    }
    for (const t of local.current?.getTracks() ?? []) t.stop();
    local.current = null;
    meters.current.clear();
    setJoined(false);
    setSpeaking(new Set());
    updateMe({ voice: false, muted: false });
  }, [uid, signal, drop, updateMe]);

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
  }, []);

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

  return { joined, muted, deafened, speaking, error, join, leave, toggleMute, toggleDeafen, onSignal };
}
