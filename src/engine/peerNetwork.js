import mqtt from 'mqtt';

const BROKER_URL = 'wss://broker.emqx.io:8084/mqtt';
const TOPIC_PREFIX = 'taller-saboteado-v2';

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createHostNetwork(roomCode, { onReady, onError, onMessage }) {
  const cleanRoom = roomCode.toUpperCase();
  const hostTopic = `${TOPIC_PREFIX}/${cleanRoom}/to-host`;
  const clientId = `host-${cleanRoom}-${Math.random().toString(36).slice(2, 8)}`;

  const client = mqtt.connect(BROKER_URL, {
    clientId,
    clean: true,
    connectTimeout: 8000,
    reconnectPeriod: 2000,
    keepalive: 25,
  });

  function sendTo(playerId, payload) {
    if (!client.connected || !playerId) return;
    const targetTopic = `${TOPIC_PREFIX}/${cleanRoom}/to-player/${playerId}`;
    try {
      client.publish(targetTopic, JSON.stringify(payload), { qos: 0 });
    } catch {
      // Ignorar error transitorio
    }
  }

  client.on('connect', () => {
    client.subscribe(hostTopic, { qos: 0 }, (err) => {
      if (err) {
        onError?.(err);
      } else {
        onReady?.(cleanRoom);
      }
    });
  });

  client.on('error', (err) => {
    onError?.(err);
  });

  client.on('message', (topic, message) => {
    if (topic !== hostTopic) return;
    try {
      const raw = JSON.parse(message.toString());
      if (!raw || typeof raw !== 'object') return;
      const responder = {
        send: (payload) => sendTo(raw.playerId, payload),
      };
      onMessage?.(raw, responder);
    } catch {
      // Ignorar payload inválido
    }
  });

  return {
    sendTo,
    destroy() {
      try {
        client.end(true);
      } catch {}
    },
  };
}

export function createClientNetwork(
  roomCode,
  playerId,
  { onConnected, onMessage, onStatus, onError }
) {
  const cleanRoom = roomCode.toUpperCase();
  const hostTopic = `${TOPIC_PREFIX}/${cleanRoom}/to-host`;
  const myTopic = `${TOPIC_PREFIX}/${cleanRoom}/to-player/${playerId}`;
  const clientId = `ply-${playerId.slice(-8)}-${Math.random().toString(36).slice(2, 6)}`;

  let destroyed = false;
  let receivedAnyState = false;
  let retryTimer = null;
  let retryCount = 0;

  onStatus?.('CONNECTING');

  const client = mqtt.connect(BROKER_URL, {
    clientId,
    clean: true,
    connectTimeout: 8000,
    reconnectPeriod: 2000,
    keepalive: 25,
  });

  function send(payload) {
    if (!client.connected) return false;
    try {
      client.publish(hostTopic, JSON.stringify(payload), { qos: 0 });
      return true;
    } catch {
      return false;
    }
  }

  function startJoinRetries() {
    if (retryTimer) clearInterval(retryTimer);
    retryCount = 0;
    retryTimer = setInterval(() => {
      if (destroyed || receivedAnyState) {
        clearInterval(retryTimer);
        retryTimer = null;
        return;
      }
      retryCount += 1;
      if (retryCount >= 5) {
        clearInterval(retryTimer);
        retryTimer = null;
        onStatus?.('NOT_FOUND');
        onError?.({ type: 'peer-unavailable' });
        return;
      }
      onConnected?.();
    }, 2200);
  }

  client.on('connect', () => {
    if (destroyed) return;
    client.subscribe(myTopic, { qos: 0 }, (err) => {
      if (destroyed) return;
      if (err) {
        onError?.(err);
        return;
      }
      onStatus?.('CONNECTED');
      onConnected?.();
      if (!receivedAnyState) {
        startJoinRetries();
      }
    });
  });

  client.on('reconnect', () => {
    if (!destroyed) onStatus?.('RECONNECTING');
  });

  client.on('offline', () => {
    if (!destroyed) onStatus?.('RECONNECTING');
  });

  client.on('error', (err) => {
    if (!destroyed) onError?.(err);
  });

  client.on('message', (topic, message) => {
    if (destroyed || topic !== myTopic) return;
    try {
      const data = JSON.parse(message.toString());
      if (data?.type === 'STATE') {
        receivedAnyState = true;
        if (retryTimer) {
          clearInterval(retryTimer);
          retryTimer = null;
        }
      }
      onMessage?.(data);
    } catch {
      // Ignorar payload inválido
    }
  });

  // Al desbloquear el celular o regresar a la pestaña, resincronizar con la TV
  const handleVisibility = () => {
    if (document.visibilityState === 'visible' && !destroyed && client.connected) {
      onConnected?.();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);

  return {
    send,
    reconnectNow() {
      receivedAnyState = false;
      onStatus?.('CONNECTING');
      if (client.connected) {
        onConnected?.();
        startJoinRetries();
      } else {
        client.reconnect();
      }
    },
    destroy() {
      destroyed = true;
      if (retryTimer) clearInterval(retryTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      try {
        client.end(true);
      } catch {}
    },
  };
}
