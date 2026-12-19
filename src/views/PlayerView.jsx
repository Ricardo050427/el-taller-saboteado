import React, { useEffect, useRef, useState } from 'react';
import { Bell, Eye, EyeOff, Send, Check, RefreshCw, Flame, Snowflake } from 'lucide-react';
import { AVATARS } from '../data/gameData';
import { PHASES } from '../engine/gameLogic';
import { createClientNetwork } from '../engine/peerNetwork';
import { Avatar } from '../components/Avatar';
import { TimerBar } from '../components/TimerBar';

function getOrCreatePlayerId() {
  const key = 'taller_saboteado_player_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

export function PlayerView({ initialRoom = '', onBack }) {
  const [playerId] = useState(() => getOrCreatePlayerId());
  const [roomCode, setRoomCode] = useState(initialRoom.toUpperCase());
  const [name, setName] = useState(() => localStorage.getItem('taller_saboteado_name') || '');
  const [avatarId, setAvatarId] = useState(
    () => localStorage.getItem('taller_saboteado_avatar') || AVATARS[0].id
  );

  const [joined, setJoined] = useState(false);
  const [connStatus, setConnStatus] = useState('IDLE'); // IDLE | CONNECTING | CONNECTED | RECONNECTING | NOT_FOUND
  const [joinError, setJoinError] = useState('');
  const [view, setView] = useState(null);

  // Estados locales de interacción
  const [showRole, setShowRole] = useState(false);
  const [giftText, setGiftText] = useState('');
  const [hideCoal, setHideCoal] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [santaCoal, setSantaCoal] = useState(false);
  const [confirmMeeting, setConfirmMeeting] = useState(false);

  const netRef = useRef(null);
  const joinPayloadRef = useRef({ playerId, name, avatarId });
  joinPayloadRef.current = { playerId, name, avatarId };

  // Limpiar inputs locales cuando cambia la ronda o fase
  useEffect(() => {
    setGiftText('');
    setHideCoal(false);
    setSelectedIds([]);
    setSantaCoal(false);
    setConfirmMeeting(false);
    if (view?.phase === PHASES.ROLE_REVEAL) {
      setShowRole(true);
    } else if (view?.phase === PHASES.WRITING) {
      setShowRole(false);
    }
  }, [view?.phase, view?.round]);

  // Limpiar conexión al desmontar
  useEffect(() => {
    return () => {
      netRef.current?.destroy();
    };
  }, []);

  const handleJoin = (e) => {
    e.preventDefault();
    const cleanRoom = roomCode.trim().toUpperCase();
    const cleanName = name.trim();
    if (cleanRoom.length < 4) {
      setJoinError('Ingresa el código de 4 letras de la TV.');
      return;
    }
    if (!cleanName) {
      setJoinError('Escribe tu nombre o apodo.');
      return;
    }

    setJoinError('');
    localStorage.setItem('taller_saboteado_name', cleanName);
    localStorage.setItem('taller_saboteado_avatar', avatarId);

    netRef.current?.destroy();
    setJoined(true);

    const net = createClientNetwork(cleanRoom, {
      onStatus: (st) => setConnStatus(st),
      onConnected: () => {
        net.send({
          type: 'JOIN',
          ...joinPayloadRef.current,
        });
      },
      onMessage: (msg) => {
        if (msg.type === 'JOIN_ERROR') {
          setJoinError(msg.message || 'No se pudo entrar a la sala.');
          setJoined(false);
          net.destroy();
          return;
        }
        if (msg.type === 'STATE') {
          setView(msg.state);
        }
      },
      onError: (err) => {
        if (err?.type === 'peer-unavailable') {
          setJoinError(`No encontramos la sala "${cleanRoom}". Revisa el código en la TV.`);
        }
      },
    });
    netRef.current = net;
  };

  const sendGift = (e) => {
    e.preventDefault();
    if (!giftText.trim()) return;
    netRef.current?.send({
      type: 'SUBMIT_GIFT',
      playerId,
      text: giftText.trim(),
      hasCoal: hideCoal,
    });
  };

  const togglePick = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const submitSantaPick = () => {
    if (selectedIds.length === 0) return;
    netRef.current?.send({
      type: 'SANTA_PICK',
      playerId,
      selectedIds,
      santaAddedCoal: santaCoal,
    });
  };

  const handleCallMeeting = () => {
    if (!confirmMeeting) {
      setConfirmMeeting(true);
      setTimeout(() => setConfirmMeeting(false), 4500);
      return;
    }
    setConfirmMeeting(false);
    netRef.current?.send({
      type: 'CALL_MEETING',
      playerId,
    });
  };

  const castVote = (targetId) => {
    netRef.current?.send({
      type: 'CAST_VOTE',
      playerId,
      targetId,
    });
  };

  const voteSanta = (targetId) => {
    netRef.current?.send({
      type: 'VOTE_SANTA',
      playerId,
      targetId,
    });
  };

  // ================= PANTALLA DE INGRESO =================
  if (!joined || !view) {
    return (
      <div className="phone-shell">
        <div className="phone-card glass-card">
          <div className="phone-top-row">
            <button className="btn-ghost btn-sm" onClick={onBack}>
              ← Inicio
            </button>
            <span className="brand-pill">📱 Control Celular</span>
          </div>

          <h1 className="phone-title">🎄 El Taller Saboteado</h1>
          <p className="muted-text">Únete a la pantalla principal de la posada</p>

          {joinError && <div className="error-box">{joinError}</div>}

          {joined && !view ? (
            <div className="connecting-box">
              <div className="spinner" />
              <p>
                {connStatus === 'NOT_FOUND'
                  ? `No se encontró la sala ${roomCode}`
                  : `Conectando a la sala ${roomCode}...`}
              </p>
              <div className="connecting-actions">
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => netRef.current?.reconnectNow()}
                >
                  <RefreshCw size={15} /> Reintentar
                </button>
                <button
                  className="btn-ghost btn-sm"
                  onClick={() => {
                    netRef.current?.destroy();
                    setJoined(false);
                  }}
                >
                  Cambiar código
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleJoin} className="join-form">
              <label className="field-label">
                Código de la sala (en la TV)
                <input
                  type="text"
                  maxLength={4}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="Ej. NAVI"
                  className="input-code"
                  autoCapitalize="characters"
                  required
                />
              </label>

              <label className="field-label">
                Tu nombre o apodo
                <input
                  type="text"
                  maxLength={16}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Carlos"
                  className="input-text"
                  required
                />
              </label>

              <div className="field-label">
                Elige tu avatar
                <div className="avatar-picker">
                  {AVATARS.map((a) => (
                    <button
                      type="button"
                      key={a.id}
                      className={`avatar-opt ${avatarId === a.id ? 'avatar-opt-active' : ''}`}
                      onClick={() => setAvatarId(a.id)}
                    >
                      <Avatar avatarId={a.id} size="md" />
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn-primary btn-lg">
                ¡Entrar al Taller!
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const isGrinch = view.me.role === 'grinch';
  const isDead = !view.me.alive;

  return (
    <div className="phone-shell">
      <div className="phone-card glass-card">
        {/* Cabecera del jugador */}
        <div className="phone-header">
          <div className="phone-me">
            <Avatar avatarId={view.me.avatarId} size="sm" dead={isDead} />
            <div>
              <strong>{view.me.name}</strong>
              <span className="mini-room">
                Sala {view.roomCode} ·{' '}
                {connStatus === 'CONNECTED' ? '🟢 En línea' : '🟡 Reconectando'}
              </span>
            </div>
          </div>

          {view.me.role && (
            <button
              type="button"
              className={`role-peek-btn ${showRole ? (isGrinch ? 'peek-grinch' : 'peek-elf') : ''}`}
              onClick={() => setShowRole((s) => !s)}
            >
              {showRole ? <EyeOff size={15} /> : <Eye size={15} />}
              {showRole ? (isGrinch ? 'GRINCH 👹' : 'DUENDE 🧝') : 'Mi rol'}
            </button>
          )}
        </div>

        {/* Tarjeta desplegable de rol secreto */}
        {showRole && view.me.role && (
          <div className={`secret-role-banner ${isGrinch ? 'banner-grinch' : 'banner-elf'}`}>
            <strong>{isGrinch ? '👹 Eres EL GRINCH' : '🧝 Eres Duende de Santa'}</strong>
            <p>
              {isGrinch
                ? 'Esconde carbón en tus regalos o sabotea cuando seas Santa de Turno. ¡Que no te descubran!'
                : 'Escribe regalos graciosos y descubre quién está metiendo carbón al trineo.'}
            </p>
            {isGrinch && view.fellowGrinches.length > 0 && (
              <div className="fellow-grinch">
                Tu cómplice Grinch:{' '}
                <strong>{view.fellowGrinches.map((g) => g.name).join(', ')}</strong>
              </div>
            )}
          </div>
        )}

        {/* ================= LOBBY ================= */}
        {view.phase === PHASES.LOBBY && (
          <div className="phone-wait">
            <div className="wait-emoji">🎄✨</div>
            <h2>¡Ya estás dentro!</h2>
            <p className="muted-text">
              Mira la pantalla principal. Esperando a que el anfitrión inicie la posada...
            </p>
          </div>
        )}

        {/* ================= REVELACIÓN DE ROL ================= */}
        {view.phase === PHASES.ROLE_REVEAL && (
          <div className="phone-wait">
            <div className="wait-emoji">{isGrinch ? '👹' : '🧝'}</div>
            <h2>{isGrinch ? '¡Eres el Grinch!' : '¡Eres Duende de Santa!'}</h2>
            <p className="muted-text">
              {isGrinch
                ? 'Tu meta: lograr 3 sabotajes sin que te saquen en una reunión.'
                : 'Tu meta: lograr 3 envíos limpios o sacar al Grinch en una reunión.'}
            </p>
            <button className="btn-secondary btn-sm" onClick={() => setShowRole(false)}>
              Ocultar mi rol
            </button>
          </div>
        )}

        {/* ================= ESPECTADOR (EXPULSADO) ================= */}
        {isDead &&
          view.phase !== PHASES.LOBBY &&
          view.phase !== PHASES.GAME_OVER &&
          view.phase !== PHASES.MEETING_RESULT && (
            <div className="phone-wait">
              <div className="wait-emoji">👻🎄</div>
              <h2>Fuiste expulsado del Taller</h2>
              <p className="muted-text">
                Ahora eres espectador. ¡Disfruta el drama en la TV y no des pistas!
              </p>
            </div>
          )}

        {/* ================= FASE 1: ESCRIBIR REGALO ================= */}
        {!isDead && view.phase === PHASES.WRITING && (
          <div className="phone-section">
            <span className="phase-tag">RONDA {view.round} · ESCRIBE UN REGALO</span>
            <p className="phone-prompt">“{view.currentPrompt}”</p>
            <TimerBar timerEnd={view.timerEnd} totalSeconds={45} />

            {view.hasSubmitted ? (
              <div className="phone-wait compact">
                <div className="wait-emoji">🎁✅</div>
                <h3>¡Regalo enviado!</h3>
                <p className="muted-text">Espera a los demás y mira la pantalla principal.</p>
              </div>
            ) : (
              <form onSubmit={sendGift} className="gift-form">
                <textarea
                  rows={3}
                  maxLength={70}
                  value={giftText}
                  onChange={(e) => setGiftText(e.target.value)}
                  placeholder="Ej. Unos calcetines de tacos al pastor..."
                  className="input-textarea"
                  required
                />
                <div className="char-count">{giftText.length}/70</div>

                {isGrinch && (
                  <button
                    type="button"
                    className={`coal-toggle ${hideCoal ? 'coal-toggle-on' : ''}`}
                    onClick={() => setHideCoal((v) => !v)}
                  >
                    <Flame size={18} />
                    <span>
                      {hideCoal
                        ? 'Carbón activado en este regalo'
                        : 'Esconder carbón en este regalo (opcional)'}
                    </span>
                  </button>
                )}

                <button type="submit" className="btn-primary btn-lg">
                  <Send size={18} /> Enviar regalo
                </button>
              </form>
            )}
          </div>
        )}

        {/* ================= FASE 1.5: VOTAR SANTA DE TURNO ================= */}
        {!isDead && view.phase === PHASES.SANTA_VOTE && (
          <div className="phone-section">
            <span className="phase-tag">RONDA {view.round} · VOTO SECRETO</span>
            <h3>¿Quién quieres que sea el Santa de Turno?</h3>
            <TimerBar timerEnd={view.timerEnd} totalSeconds={25} />

            {view.hasVotedSanta ? (
              <div className="phone-wait compact">
                <div className="wait-emoji">🗳️🤫</div>
                <h3>¡Voto secreto enviado!</h3>
                <p className="muted-text">
                  Nadie verá por quién votaste. Esperando a los demás...
                </p>
              </div>
            ) : (
              <div className="vote-list">
                {view.players
                  .filter((p) => p.alive)
                  .map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className="vote-item"
                      onClick={() => voteSanta(p.id)}
                    >
                      <Avatar avatarId={p.avatarId} size="sm" />
                      <span>
                        {p.name} {p.id === view.me.id ? '(Tú)' : ''}
                      </span>
                      <span className="vote-arrow">Elegir 🎅</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ================= FASE 2: SANTA ELIGE 3 (SIN TIEMPO) ================= */}
        {!isDead && view.phase === PHASES.SANTA_PICKING && (
          <div className="phone-section">
            {view.isSanta ? (
              <>
                <span className="phase-tag">🎅 ¡ERES EL SANTA DE TURNO!</span>
                <h3>Elige 3 regalos para subir al trineo ({selectedIds.length}/3)</h3>
                <p className="muted-text">Tómate el tiempo que quieras para leerlos todos.</p>

                <div className="pick-list">
                  {view.santaOptions.map((opt) => {
                    const active = selectedIds.includes(opt.id);
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        className={`pick-item ${active ? 'pick-item-active' : ''}`}
                        onClick={() => togglePick(opt.id)}
                      >
                        <span>“{opt.text}”</span>
                        <span className="pick-check">{active ? <Check size={18} /> : '+'}</span>
                      </button>
                    );
                  })}
                </div>

                {isGrinch && (
                  <button
                    type="button"
                    className={`coal-toggle ${santaCoal ? 'coal-toggle-on' : ''}`}
                    onClick={() => setSantaCoal((v) => !v)}
                  >
                    <Flame size={18} />
                    <span>
                      {santaCoal
                        ? 'Sabotearás este envío como Santa'
                        : 'Colar carbón en este envío (poder Grinch)'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn-primary btn-lg"
                  disabled={selectedIds.length < Math.min(3, view.santaOptions.length)}
                  onClick={submitSantaPick}
                >
                  Subir {selectedIds.length} regalos al Trineo 🛷
                </button>
              </>
            ) : (
              <div className="phone-wait">
                <div className="wait-emoji">🎅📋</div>
                <h2>{view.santaName} es el Santa de Turno</h2>
                <p className="muted-text">
                  Está eligiendo 3 regalos en secreto.{' '}
                  <strong>Ahorita no tienes que hacer nada</strong> — ¡mira la pantalla principal!
                </p>
                <div className="idle-chip">
                  <Snowflake size={16} /> Esperando a Santa...
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= FASE 3: REVELACIÓN ================= */}
        {!isDead && view.phase === PHASES.REVEAL && (
          <div className="phone-wait">
            <div className="wait-emoji">
              {view.revealStep === 'RESULT'
                ? view.lastRoundExploded
                  ? '💣👹'
                  : '⭐🎅'
                : '📺✨'}
            </div>
            <h2>
              {view.revealStep === 'RESULT'
                ? view.lastRoundExploded
                  ? '¡Hubo carbón en el envío!'
                  : '¡Envío limpio para Santa!'
                : '¡Mira la pantalla principal!'}
            </h2>
            <p className="muted-text">
              {view.revealStep === 'RESULT'
                ? '¿Ya sabes quién es el Grinch? Puedes convocar reunión abajo.'
                : 'Se están revelando los 3 regalos elegidos por Santa...'}
            </p>
          </div>
        )}

        {/* ================= REUNIÓN DE EMERGENCIA ================= */}
        {!isDead && view.phase === PHASES.MEETING && view.meeting && (
          <div className="phone-section">
            <div className="meeting-phone-banner">
              <Bell size={18} /> Reunión convocada por {view.meeting.callerName}
            </div>
            <h3>¿A quién expulsamos del Taller?</h3>
            <TimerBar timerEnd={view.timerEnd} totalSeconds={60} />

            {view.meeting.hasVoted ? (
              <div className="phone-wait compact">
                <div className="wait-emoji">🗳️✅</div>
                <h3>¡Voto registrado!</h3>
                <p className="muted-text">Esperando a que voten los demás...</p>
              </div>
            ) : (
              <div className="vote-list">
                {view.players
                  .filter((p) => p.alive)
                  .map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className="vote-item"
                      onClick={() => castVote(p.id)}
                    >
                      <Avatar avatarId={p.avatarId} size="sm" />
                      <span>
                        {p.name} {p.id === view.me.id ? '(Tú)' : ''}
                      </span>
                      <span className="vote-arrow">Votar</span>
                    </button>
                  ))}

                <button
                  type="button"
                  className="vote-item vote-skip"
                  onClick={() => castVote('SKIP')}
                >
                  <span>🤷‍♂️ Saltar voto (no sacar a nadie)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= RESULTADO DE REUNIÓN ================= */}
        {view.phase === PHASES.MEETING_RESULT && (
          <div className="phone-wait">
            <div className="wait-emoji">📺🔔</div>
            <h2>Mira la pantalla principal</h2>
            <p className="muted-text">Se está revelando el resultado de la votación...</p>
          </div>
        )}

        {/* ================= FIN DEL JUEGO ================= */}
        {view.phase === PHASES.GAME_OVER && (
          <div className="phone-wait">
            <div className="wait-emoji">{view.winner === 'SANTA' ? '🎅🏆' : '👹🎄'}</div>
            <h2>
              {view.winner === 'SANTA' ? '¡Ganó Santa!' : '¡El Grinch se robó la posada!'}
            </h2>
            <p className="muted-text">{view.winReason}</p>
            <p className="muted-text">Mira el replay de sabotajes en la pantalla principal.</p>
          </div>
        )}

        {/* BOTÓN DE REUNIÓN DE EMERGENCIA (disponible en cualquier momento válido) */}
        {view.canCallMeeting && (
          <div className="meeting-footer">
            <button
              type="button"
              className={`btn-meeting ${confirmMeeting ? 'btn-meeting-confirm' : ''}`}
              onClick={handleCallMeeting}
            >
              <Bell size={18} />
              {confirmMeeting
                ? '¿Seguro? Toca otra vez para sonar la alarma'
                : 'Convocar Reunión (1 uso)'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
