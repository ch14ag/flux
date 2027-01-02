import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
export type Peer = {
  id: string;
  name: string;
  avatar: number[];
  voice: boolean;
};
type Link = {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  ice: RTCIceCandidateInit[];
  queue: Promise<void>;
  retries: number;
  blocked: boolean;
};
type Signal = {
  desc?: RTCSessionDescriptionInit;
  ice?: RTCIceCandidateInit;
  retry?: boolean;
};

export function useVoice(
  sock: Socket,
  peers: Peer[],
  toast: (s: string) => void,
) {
  const links = useRef(new Map<string, Link>()),
    stream = useRef<MediaStream | null>(null),
    servers = useRef<RTCIceServer[]>([]),
    attempt = useRef(0);
  const [active, set] = useState(false),
    [muted, mute] = useState(false),
    [waiting, wait] = useState(false),
    [connected, show] = useState(0),
    [blocked, block] = useState(false);
  function count() {
    const all = [...links.current.values()];
    show(all.filter((l) => l.pc.connectionState === "connected").length);
    block(all.some((l) => l.blocked));
  }
  function close(id: string) {
    const l = links.current.get(id);
    if (!l) return;
    links.current.delete(id);
    l.pc.onicecandidate = l.pc.ontrack = l.pc.onconnectionstatechange = null;
    l.pc.close();
    l.audio.pause();
    l.audio.srcObject = null;
    count();
  }
  function leave() {
    attempt.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    links.current.forEach((_, id) => close(id));
    wait(false);
    set(false);
    mute(false);
    block(false);
    if (sock.connected) sock.emit("voice", false);
  }
  async function join() {
    if (waiting || stream.current) return;
    if (!sock.connected)
      return toast("Reconnect to the board before joining voice.");
    if (!window.isSecureContext)
      return toast(
        "Open Flux over HTTPS or localhost. Browsers block microphones on plain HTTP Wi-Fi links.",
      );
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection)
      return toast(
        "Open this board in a browser that supports microphone calls.",
      );
    const session = ++attempt.current;
    wait(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      if (session !== attempt.current || !sock.connected) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      media.getAudioTracks()[0].onended = () => {
        leave();
        toast("Microphone disconnected. Reconnect it and join again.");
      };
      try {
        servers.current = await sock.timeout(6000).emitWithAck("voice-config");
      } catch {
        if (session === attempt.current) {
          leave();
          toast("Could not reach the voice service. Join again.");
        }
        return;
      }
      if (session !== attempt.current || !sock.connected) return;
      set(true);
      sock.emit("voice", true);
    } catch (e) {
      if (session !== attempt.current) return;
      leave();
      const name = e instanceof Error ? e.name : "";
      toast(
        name === "NotFoundError"
          ? "No microphone found. Connect one and try again."
          : name === "NotReadableError"
            ? "Microphone unavailable. Check your device and close other calling apps."
            : "Allow microphone access in your browser and system settings, then join again.",
      );
    } finally {
      if (session === attempt.current) wait(false);
    }
  }
  function send(to: string, l: Link, data: Signal) {
    if (sock.connected && links.current.get(to) === l)
      sock.emit("signal", { to, data });
  }
  async function play(l: Link) {
    if (!l.audio.srcObject) return;
    try {
      await l.audio.play();
      l.blocked = false;
    } catch {
      l.blocked = !!l.audio.srcObject;
    }
    count();
  }
  // Serialize descriptions and candidates, including when ICE arrives before the offer.
  function enqueue(id: string, l: Link, fn: () => Promise<void>) {
    l.queue = l.queue
      .then(async () => {
        if (links.current.get(id) === l) await fn();
      })
      .catch(() => {
        if (links.current.get(id) === l)
          toast("Voice negotiation failed. Leave and rejoin voice.");
      });
  }
  async function offer(id: string, l: Link, restart = false) {
    const pc = l.pc;
    if (pc.signalingState !== "stable") return;
    await pc.setLocalDescription(await pc.createOffer({ iceRestart: restart }));
    send(id, l, { desc: pc.localDescription! });
  }
  function get(id: string) {
    const saved = links.current.get(id);
    if (saved) return saved;
    const pc = new RTCPeerConnection({ iceServers: servers.current });
    const audio = new Audio();
    audio.autoplay = true;
    const l: Link = {
      pc,
      audio,
      ice: [],
      queue: Promise.resolve(),
      retries: 0,
      blocked: false,
    };
    links.current.set(id, l);
    const local = stream.current!;
    local.getAudioTracks().forEach((t) => pc.addTrack(t, local));
    pc.onicecandidate = (e) => {
      if (e.candidate) send(id, l, { ice: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      audio.srcObject = e.streams[0] ?? new MediaStream([e.track]);
      void play(l);
    };
    pc.onconnectionstatechange = () => {
      count();
      if (pc.connectionState === "connected") l.retries = 0;
      if (pc.connectionState !== "failed") return;
      if (l.retries++ > 0) {
        toast(
          "Voice could not connect. Try a different network or ask the host to configure TURN.",
        );
        return;
      }
      // The same peer initiates both the first offer and any ICE restart.
      if (sock.id && sock.id < id) enqueue(id, l, () => offer(id, l, true));
      else send(id, l, { retry: true });
    };
    return l;
  }
  useEffect(() => {
    function signal({ from, data }: { from: string; data: Signal }) {
      if (!stream.current || !sock.id || !data) return;
      try {
        const l = get(from);
        enqueue(from, l, async () => {
          const { pc, ice } = l;
          if (data.retry) {
            if (sock.id && sock.id < from && pc.connectionState !== "connected")
              await offer(from, l, true);
            return;
          }
          if (data.ice) {
            if (pc.remoteDescription) await pc.addIceCandidate(data.ice);
            else ice.push(data.ice);
            return;
          }
          if (!data.desc) return;
          await pc.setRemoteDescription(data.desc);
          if (data.desc.type === "offer") {
            await pc.setLocalDescription(await pc.createAnswer());
            send(from, l, { desc: pc.localDescription! });
          }
          for (const candidate of ice.splice(0))
            await pc.addIceCandidate(candidate);
        });
      } catch {
        toast(
          "Could not open the voice connection. Check the host’s voice settings.",
        );
      }
    }
    sock.on("signal", signal);
    sock.on("disconnect", leave);
    window.addEventListener("pagehide", leave);
    return () => {
      sock.off("signal", signal);
      sock.off("disconnect", leave);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [sock]);
  useEffect(() => {
    if (!active || !stream.current) return;
    const others = peers.filter((p) => p.voice && p.id !== sock.id);
    links.current.forEach((_, id) => {
      if (!others.some((p) => p.id === id)) close(id);
    });
    for (const { id } of others) {
      if (!sock.id || sock.id > id || links.current.has(id)) continue;
      try {
        const l = get(id);
        enqueue(id, l, () => offer(id, l));
      } catch {
        toast(
          "Could not open the voice connection. Check the host’s voice settings.",
        );
      }
    }
  }, [active, peers, sock]);
  return {
    join,
    leave,
    muted,
    active,
    waiting,
    connected,
    blocked,
    listen() {
      links.current.forEach((l) => void play(l));
    },
    toggle() {
      stream.current?.getAudioTracks().forEach((t) => (t.enabled = muted));
      mute(!muted);
    },
  };
}
