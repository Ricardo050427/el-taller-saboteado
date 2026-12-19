import Peer from 'peerjs';

const PEER_PREFIX = 'taller-posada-2026-';

const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
    ],
  },
};

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createHostNetwork(roomCode, { onReady, onError, onMessage, onDisconnect }) {
  const peerId = `${PEER_PREFIX}${roomCode.toUpperCase()}`;
  const peer = new Peer(peerId, PEER_CONFIG);
  const connections = new Map(); // playerId -> DataConnection

  peer.on('open', () => {
    onReady?.(roomCode);
  });

  peer.on('error', (err) => {
    onError?.(err);
  });

  peer.on('connection', (conn) => {
    let boundPlayerId = null;

    conn.on('data', (raw) => {
      if (!raw || typeof raw !== 'object') return;
      if (raw.type === 'JOIN' && raw.playerId) {
        boundPlayerId = raw.playerId;
        connections.set(boundPlayerId, conn);
      }
      onMessage?.(raw, conn);
    });

    conn.on('close', () => {
      if (boundPlayerId && connections.get(boundPlayerId) === conn) {
        connections.delete(boundPlayerId);
        onDisconnect?.(boundPlayerId);
      }
    });
  });

  return {
    sendTo(playerId, payload) {
      const conn = connections.get(playerId);
      if (conn && conn.open) {
        try {
          conn.send(payload);
        } catch {
          // Ignorar error transitorio de envío
        }
      }
    },
    destroy() {
      connections.forEach((c) => c.close());
      connections.clear();
      peer.destroy();
    },
  };
}

export function createClientNetwork(roomCode, { onConnected, onMessage, onStatus, onError }) {
  const targetId = `${PEER_PREFIX}${roomCode.toUpperCase()}`;
  let peer = null;
  let conn = null;
  let destroyed = false;
  let reconnectTimer = null;

  function connect() {
    if (destroyed) return;
    onStatus?.('CONNECTING');

    if (peer) {
      try {
        peer.destroy();
      } catch {}
    }

    peer = new Peer(PEER_CONFIG);

    peer.on('open', () => {
      if (destroyed) return;
      conn = peer.connect(targetId, { reliable: true });

      conn.on('open', () => {
        if (destroyed) return;
        onStatus?.('CONNECTED');
        onConnected?.();
      });

      conn.on('data', (data) => {
        if (!destroyed) onMessage?.(data);
      });

      conn.on('close', () => {
        if (destroyed) return;
        onStatus?.('RECONNECTING');
        scheduleReconnect();
      });

      conn.on('error', (err) => {
        if (destroyed) return;
        onError?.(err);
        onStatus?.('RECONNECTING');
        scheduleReconnect();
      });
    });

    peer.on('error', (err) => {
      if (destroyed) return;
      if (err.type === 'peer-unavailable') {
        onStatus?.('NOT_FOUND');
        onError?.(err);
      } else {
        onStatus?.('RECONNECTING');
        scheduleReconnect();
      }
    });
  }

  function scheduleReconnect() {
    if (destroyed || reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, 2500);
  }

  connect();

  return {
    send(payload) {
      if (conn && conn.open) {
        try {
          conn.send(payload);
          return true;
        } catch {
          return false;
        }
      }
      return false;
    },
    reconnectNow() {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      connect();
    },
    destroy() {
      destroyed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      try {
        conn?.close();
        peer?.destroy();
      } catch {}
    },
  };
}
