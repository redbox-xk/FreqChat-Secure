import { getWsUrl } from "./query-client";

type Listener = (data: any) => void;

let socket: WebSocket | null = null;
let token: string | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let destroyed = false;

const listeners = new Map<string, Set<Listener>>();

function emit(type: string, data: any) {
  const set = listeners.get(type);
  if (set) for (const fn of set) fn(data);
}

export function connectWS(authToken: string) {
  destroyed = false;
  token = authToken;

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket) {
    socket.onclose = null;
    socket.close();
    socket = null;
  }

  try {
    const url = `${getWsUrl()}ws?token=${authToken}`;
    socket = new WebSocket(url);

    socket.onopen = () => {
      emit("connected", {});
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data as string);
        if (data?.type) emit(data.type, data);
      } catch {}
    };

    socket.onclose = () => {
      socket = null;
      if (!destroyed && token) {
        reconnectTimer = setTimeout(() => connectWS(token!), 3000);
      }
    };

    socket.onerror = () => {};
  } catch {}
}

export function disconnectWS() {
  destroyed = true;
  token = null;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket) {
    socket.onclose = null;
    socket.close();
    socket = null;
  }
}

export function onWS(type: string, fn: Listener): () => void {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type)!.add(fn);
  return () => {
    listeners.get(type)?.delete(fn);
  };
}
