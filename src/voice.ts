import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
export type Peer = {
  id: string;
  name: string;
  avatar: number[];
  voice: boolean;
};
export function useVoice(
  sock: Socket,
  peers: Peer[],
  toast: (s: string) => void,
) {
  type Link = {
    pc: RTCPeerConnection;
    audio: HTMLAudioElement;
    ice: RTCIceCandidateInit[];
  };
  const links = useRef(new Map<string, Link>()),
    stream = useRef<MediaStream | null>(null);
  const [active, set] = useState(false),
    [muted, mute] = useState(false),
    [waiting, wait] = useState(false),
    [connected, show] = useState(0),
    [blocked, block] = useState(false);
  function count() {
    show(
      [...links.current.values()].filter(
        (l) => l.pc.connectionState === "connected",
      ).length,
    );
  }
  function close(id: string) {
    let l = links.current.get(id);
    if (!l) return;
    l.pc.close();
    l.audio.pause();
    l.audio.srcObject = null;
    links.current.delete(id);
    count();
  }
  function leave() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    links.current.forEach((_, id) => close(id));
    set(false);
    mute(false);
    block(false);
    if (sock.connected) sock.emit("voice", false);
  }
  async function join() {
    if (waiting || stream.current) return;
    wait(true);
    try {
      let media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      if (!sock.connected) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      media.getAudioTracks()[0].onended = leave;
      set(true);
      sock.emit("voice", true);
    } catch {
      toast("Allow microphone access to join voice.");
    } finally {
      wait(false);
    }
  }
  function send(to: string, data: unknown) {
    sock.emit("signal", { to, data });
  }
  function get(id: string) {
    let l = links.current.get(id);
    if (l) return l;
    let pc = new RTCPeerConnection({ iceServers: [] }),
      audio = new Audio();
    l = { pc, audio, ice: [] };
    links.current.set(id, l);
    stream
      .current!.getAudioTracks()
      .forEach((t) => pc.addTrack(t, stream.current!));
    pc.onicecandidate = (e) => {
      if (e.candidate) send(id, { ice: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      audio.srcObject = e.streams[0];
      audio.play().catch(() => block(true));
    };
    pc.onconnectionstatechange = () => {
      count();
      if (pc.connectionState === "failed")
        toast("Voice connection failed. Rejoin to retry.");
    };
    return l;
  }
  useEffect(() => {
    async function signal({ from, data }: any) {
      if (!stream.current) return;
      try {
        let { pc, ice } = get(from);
        if (data.ice) {
          if (pc.remoteDescription) await pc.addIceCandidate(data.ice);
          else ice.push(data.ice);
          return;
        }
        await pc.setRemoteDescription(data.desc);
        for (let i of ice.splice(0)) await pc.addIceCandidate(i);
        if (data.desc.type === "offer") {
          await pc.setLocalDescription(await pc.createAnswer());
          send(from, { desc: pc.localDescription });
        }
      } catch {
        toast("Voice connection interrupted. Rejoin to retry.");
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
  }, []);
  useEffect(() => {
    if (!active) return;
    let others = peers.filter((p) => p.voice && p.id !== sock.id);
    links.current.forEach((_, id) => {
      if (!others.some((p) => p.id === id)) close(id);
    });
    others.forEach(async (p) => {
      if (!sock.id || sock.id > p.id || links.current.has(p.id)) return;
      try {
        let { pc } = get(p.id);
        await pc.setLocalDescription(await pc.createOffer());
        send(p.id, { desc: pc.localDescription });
      } catch {
        toast("Unable to start voice link");
      }
    });
  }, [active, peers]);
  return {
    join,
    leave,
    muted,
    active,
    waiting,
    connected,
    blocked,
    listen() {
      block(false);
      links.current.forEach((l) => l.audio.play().catch(() => block(true)));
    },
    toggle() {
      stream.current?.getAudioTracks().forEach((t) => (t.enabled = muted));
      mute(!muted);
    },
  };
}
