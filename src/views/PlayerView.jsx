import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Eye,
  EyeOff,
  Send,
  Check,
  RefreshCw,
  Flame,
  Snowflake,
  Smartphone,
  ArrowLeft,
  Gift,
  Vote,
  Crown,
  Tv,
  Ghost,
  ShieldAlert,
  Sparkles,
  Plus,
  Camera,
  Image as ImageIcon,
  Palette,
  Type,
} from 'lucide-react';
import { GAME_MODES, MODE_META } from '../data/gameData';
import { PHASES, REVEAL_STEPS } from '../engine/gameLogic';
import { createClientNetwork } from '../engine/peerNetwork';
import { compressSelfie } from '../utils/photo';
import { Avatar } from '../components/Avatar';
import { TimerBar } from '../components/TimerBar';
import { DrawingPad } from '../components/DrawingPad';
import { WinterLandscape, GiftBoxIcon } from '../components/FestiveArt';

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
    () => localStorage.getItem('taller_saboteado_photo') || ''
  );
  const [photoBusy, setPhotoBusy] = useState(false);

  const [joined, setJoined] = useState(false);
  const [connStatus, setConnStatus] = useState('IDLE');
  const [joinError, setJoinError] = useState('');
  const [view, setView] = useState(null);

  const [showRole, setShowRole] = useState(false);
  const [giftText, setGiftText] = useState('');
  const [submissionImage, setSubmissionImage] = useState('');
  const [gestureBusy, setGestureBusy] = useState(false);
  const [hideCoal, setHideCoal] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [santaCoal, setSantaCoal] = useState(false);
  const [confirmMeeting, setConfirmMeeting] = useState(false);

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const gestureCameraRef = useRef(null);
  const gestureGalleryRef = useRef(null);

  const netRef = useRef(null);
  const joinPayloadRef = useRef({ playerId, name, avatarId });
  joinPayloadRef.current = { playerId, name, avatarId };

  useEffect(() => {
    setGiftText('');
    setSubmissionImage('');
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

  useEffect(() => {
    return () => {
      netRef.current?.destroy();
    };
  }, []);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setJoinError('');
    setPhotoBusy(true);
    try {
      const dataUrl = await compressSelfie(file, 144, 0.72);
      setAvatarId(dataUrl);
      try {
        localStorage.setItem('taller_saboteado_photo', dataUrl);
      } catch {}
    } catch (err) {
      setJoinError(err?.message || 'No se pudo procesar la foto. Intenta con otra.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleGesturePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setGestureBusy(true);
    try {
      const dataUrl = await compressSelfie(file, 240, 0.74);
      setSubmissionImage(dataUrl);
    } catch {
      // Ignorar error de formato
    } finally {
      setGestureBusy(false);
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    const cleanRoom = roomCode.trim().toUpperCase();
    const cleanName = name.trim();
    if (cleanRoom.length < 4) {
      setJoinError('Ingresa el código de 4 letras de la pantalla principal.');
      return;
    }
    if (!cleanName) {
      setJoinError('Escribe tu nombre o apodo para entrar.');
      return;
    }
    if (!avatarId) {
      setJoinError('Tómate una selfie o elige una foto para tu avatar.');
      return;
    }

    setJoinError('');
    localStorage.setItem('taller_saboteado_name', cleanName);

    netRef.current?.destroy();
    setJoined(true);

    const net = createClientNetwork(cleanRoom, playerId, {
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

  const sendSubmission = (e) => {
    e.preventDefault();
    if (!view) return;
    if (view.mode === GAME_MODES.TEXT && !giftText.trim()) return;
    if (view.mode !== GAME_MODES.TEXT && !submissionImage) return;

    netRef.current?.send({
      type: 'SUBMIT_GIFT',
      playerId,
      contentType: view.mode,
      text: view.mode === GAME_MODES.TEXT ? giftText.trim() : '',
      image: view.mode !== GAME_MODES.TEXT ? submissionImage : '',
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
        <div className="snow-layer" aria-hidden="true" />
        <WinterLandscape />
        <div className="phone-card snow-card phase-enter">
          <div className="phone-top-row">
            <button className="btn-light-ghost btn-sm" onClick={onBack}>
              <ArrowLeft size={16} strokeWidth={2.3} /> Inicio
            </button>
            <span className="phone-mode-tag">
              <Smartphone size={14} strokeWidth={2.3} /> Control Celular
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <GiftBoxIcon size={50} />
          </div>
          <h1 className="phone-title">El Taller Saboteado</h1>
          <p className="muted-text" style={{ textAlign: 'center' }}>
            Conéctate a la pantalla principal de la posada
          </p>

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
                  <RefreshCw size={15} strokeWidth={2.2} /> Reintentar
                </button>
                <button
                  className="btn-light-ghost btn-sm"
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
                  placeholder="NAVI"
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
                Tu foto de avatar
                <div className="selfie-picker">
                  <button
                    type="button"
                    className={`selfie-preview ${avatarId ? 'selfie-has-photo' : ''}`}
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={photoBusy}
                  >
                    {avatarId ? (
                      <img src={avatarId} alt="Tu selfie" className="selfie-img" />
                    ) : (
                      <span className="selfie-placeholder">
                        <Camera size={28} strokeWidth={2.2} />
                        <span>Selfie</span>
                      </span>
                    )}
                  </button>

                  <div className="selfie-actions">
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => cameraInputRef.current?.click()}
                      disabled={photoBusy}
                    >
                      <Camera size={16} strokeWidth={2.3} />
                      {photoBusy
                        ? 'Procesando...'
                        : avatarId
                        ? 'Tomar otra selfie'
                        : 'Tomar selfie'}
                    </button>

                    <button
                      type="button"
                      className="btn-light-ghost btn-sm"
                      onClick={() => galleryInputRef.current?.click()}
                      disabled={photoBusy}
                    >
                      <ImageIcon size={15} strokeWidth={2.2} /> Elegir de galería
                    </button>
                  </div>

                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handlePhotoSelect}
                    hidden
                  />
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    hidden
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary btn-lg" disabled={!avatarId || photoBusy}>
                Entrar al Taller
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const isGrinch = view.me.role === 'grinch';
  const isDead = !view.me.alive;
  const modeInfo = MODE_META[view.mode] || MODE_META.TEXT;
  const canSubmitNow =
    view.mode === GAME_MODES.TEXT ? Boolean(giftText.trim()) : Boolean(submissionImage);

  return (
    <div className="phone-shell">
      <div className="snow-layer" aria-hidden="true" />
      <WinterLandscape />

      <div className="phone-card snow-card phase-enter" key={`${view.phase}-${view.round}`}>
        {/* Cabecera del jugador */}
        <div className="phone-header">
          <div className="phone-me">
            <Avatar avatarId={view.me.avatarId} name={view.me.name} size="sm" dead={isDead} />
            <div>
              <strong>{view.me.name}</strong>
              <span className="mini-room">
                <span className={`dot ${connStatus === 'CONNECTED' ? 'dot-green' : 'dot-amber'}`} />
                Sala {view.roomCode}
              </span>
            </div>
          </div>

          {view.me.role && (
            <button
              type="button"
              className={`role-peek-btn ${showRole ? (isGrinch ? 'peek-grinch' : 'peek-elf') : ''}`}
              onClick={() => setShowRole((s) => !s)}
            >
              {showRole ? (
                <EyeOff size={15} strokeWidth={2.2} />
              ) : (
                <Eye size={15} strokeWidth={2.2} />
              )}
              {showRole ? (isGrinch ? 'Grinch' : 'Duende') : 'Mi rol'}
            </button>
          )}
        </div>

        {/* Tarjeta desplegable de rol secreto */}
        {showRole && view.me.role && (
          <div className={`secret-role-banner ${isGrinch ? 'banner-grinch' : 'banner-elf'}`}>
            <strong>{isGrinch ? 'Eres El Grinch' : 'Eres Duende de Santa'}</strong>
            <p>
              {isGrinch
                ? `Solo recibirás una pista en cada reto. Disimula y logra ${view.grinchTarget} explosiones para ganar.`
                : `Cumple los retos y logra ${view.santaTarget} envíos limpios (o saca al Grinch en reunión).`}
            </p>
            {isGrinch && view.fellowGrinches.length > 0 && (
              <div className="fellow-grinch">
                Tu cómplice Grinch: {view.fellowGrinches.map((g) => g.name).join(', ')}
              </div>
            )}
          </div>
        )}

        {/* ================= LOBBY ================= */}
        {view.phase === PHASES.LOBBY && (
          <div className="phone-wait">
            <GiftBoxIcon size={58} />
            <h2>¡Ya estás dentro!</h2>
            <p className="muted-text">
              Mira la pantalla principal. Esperando a que el anfitrión empiece la partida.
            </p>
          </div>
        )}

        {/* ================= REVELACIÓN DE ROL ================= */}
        {view.phase === PHASES.ROLE_REVEAL && (
          <div className="phone-wait">
            <div className={`phone-wait-icon ${isGrinch ? 'icon-grinch' : 'icon-pine'}`}>
              {isGrinch ? (
                <Flame size={34} strokeWidth={2.3} />
              ) : (
                <Sparkles size={34} strokeWidth={2.3} />
              )}
            </div>
            <h2>{isGrinch ? '¡Eres el Grinch!' : '¡Eres Duende de Santa!'}</h2>
            <p className="muted-text">
              {isGrinch
                ? `Recibirás pistas en vez de la frase exacta. Ganas con ${view.grinchTarget} explosiones.`
                : `Ganas con ${view.santaTarget} envíos limpios o descubriendo al Grinch.`}
            </p>
            <button className="btn-secondary btn-sm" onClick={() => setShowRole(false)}>
              Ocultar mi rol
            </button>
          </div>
        )}

        {/* ================= ESPECTADOR ================= */}
        {isDead &&
          view.phase !== PHASES.LOBBY &&
          view.phase !== PHASES.GAME_OVER &&
          view.phase !== PHASES.MEETING_RESULT && (
            <div className="phone-wait">
              <div className="phone-wait-icon">
                <Ghost size={34} strokeWidth={2.2} />
              </div>
              <h2>Fuiste expulsado del Taller</h2>
              <p className="muted-text">
                Ahora eres espectador. Disfruta el drama en la TV y no des pistas.
              </p>
            </div>
          )}

        {/* ================= FASE 1: CREAR (TEXTO / DIBUJO / FOTO) ================= */}
        {!isDead && view.phase === PHASES.WRITING && (
          <div className="phone-section">
            <div className="mode-badge-pill">
              {view.mode === GAME_MODES.DRAW ? (
                <Palette size={15} strokeWidth={2.3} />
              ) : view.mode === GAME_MODES.PHOTO ? (
                <Camera size={15} strokeWidth={2.3} />
              ) : (
                <Type size={15} strokeWidth={2.3} />
              )}
              Ronda {view.round} · {modeInfo.title}
            </div>

            {view.isHintOnly ? (
              <div className="grinch-hint-box">
                <strong>Tu pista de Grinch (improvisa sin que sospechen):</strong>
                <p>{view.promptForMe}</p>
              </div>
            ) : (
              <p className="phone-prompt">“{view.promptForMe}”</p>
            )}

            <TimerBar timerEnd={view.timerEnd} totalSeconds={60} />

            {view.hasSubmitted ? (
              <div className="phone-wait compact">
                <div className="phone-wait-icon icon-pine">
                  <Check size={34} strokeWidth={2.6} />
                </div>
                <h3>¡Enviado al Taller!</h3>
                <p className="muted-text">Espera a los demás y mira la pantalla principal.</p>
              </div>
            ) : (
              <form onSubmit={sendSubmission} className="gift-form">
                {view.mode === GAME_MODES.TEXT && (
                  <>
                    <label className="field-label">
                      Tu idea de regalo
                      <textarea
                        rows={3}
                        maxLength={70}
                        value={giftText}
                        onChange={(e) => setGiftText(e.target.value)}
                        placeholder="Ej. Unos calcetines de tacos al pastor..."
                        className="input-textarea"
                        required
                      />
                    </label>
                    <div className="char-count">{giftText.length}/70</div>
                  </>
                )}

                {view.mode === GAME_MODES.DRAW && (
                  <DrawingPad onChange={(dataUrl) => setSubmissionImage(dataUrl)} />
                )}

                {view.mode === GAME_MODES.PHOTO && (
                  <div className="gesture-capture-box">
                    {submissionImage ? (
                      <img
                        src={submissionImage}
                        alt="Tu gesto"
                        className="gesture-preview-img"
                      />
                    ) : (
                      <div className="gesture-empty">
                        <Camera size={34} strokeWidth={2.1} />
                        <span>Tómate una foto haciendo el gesto</span>
                      </div>
                    )}

                    <div className="gesture-btns">
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => gestureCameraRef.current?.click()}
                        disabled={gestureBusy}
                      >
                        <Camera size={16} strokeWidth={2.3} />
                        {gestureBusy
                          ? 'Procesando...'
                          : submissionImage
                          ? 'Repetir foto'
                          : 'Abrir cámara'}
                      </button>
                      <button
                        type="button"
                        className="btn-light-ghost btn-sm"
                        onClick={() => gestureGalleryRef.current?.click()}
                        disabled={gestureBusy}
                      >
                        <ImageIcon size={15} strokeWidth={2.2} /> Galería
                      </button>
                    </div>

                    <input
                      ref={gestureCameraRef}
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={handleGesturePhoto}
                      hidden
                    />
                    <input
                      ref={gestureGalleryRef}
                      type="file"
                      accept="image/*"
                      onChange={handleGesturePhoto}
                      hidden
                    />
                  </div>
                )}

                {isGrinch && (
                  <button
                    type="button"
                    className={`coal-toggle ${hideCoal ? 'coal-toggle-on' : ''}`}
                    onClick={() => setHideCoal((v) => !v)}
                  >
                    <Flame size={18} strokeWidth={2.3} />
                    <span>
                      {hideCoal
                        ? 'Carbón activado en tu envío'
                        : 'Esconder carbón en tu envío (opcional)'}
                    </span>
                  </button>
                )}

                <button type="submit" className="btn-primary btn-lg" disabled={!canSubmitNow}>
                  <Send size={18} strokeWidth={2.3} /> Enviar al Taller
                </button>
              </form>
            )}
          </div>
        )}

        {/* ================= FASE 1.5: SHOWCASE EN TV ================= */}
        {!isDead && view.phase === PHASES.SHOWCASE && (
          <div className="phone-wait">
            <div className="phone-wait-icon">
              <Tv size={34} strokeWidth={2.2} />
            </div>
            <h2>Mira la pantalla principal</h2>
            <p className="muted-text">
              Estamos viendo las respuestas una por una. Al terminar se desbloqueará la votación
              para elegir al Santa de Turno.
            </p>
            <div className="idle-chip">
              <Snowflake size={16} strokeWidth={2.2} /> Votación en breve...
            </div>
          </div>
        )}

        {/* ================= FASE 2: VOTAR SANTA DE TURNO ================= */}
        {!isDead && view.phase === PHASES.SANTA_VOTE && (
          <div className="phone-section">
            <h3>¿Quién será el Santa de Turno?</h3>
            <p className="muted-text">
              Mira todas las respuestas en la TV y vota en secreto por alguien en quien confíes.
            </p>
            <TimerBar timerEnd={view.timerEnd} totalSeconds={25} />

            {view.hasVotedSanta ? (
              <div className="phone-wait compact">
                <div className="phone-wait-icon icon-pine">
                  <Vote size={32} strokeWidth={2.3} />
                </div>
                <h3>Voto secreto enviado</h3>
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
                      onClick={() => voteSanta(p.id)}
                    >
                      <Avatar avatarId={p.avatarId} name={p.name} size="sm" />
                      <span>
                        {p.name} {p.id === view.me.id ? '(Tú)' : ''}
                      </span>
                      <span className="vote-arrow">Elegir</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ================= FASE 3: SANTA ELIGE 3 (SIN TIEMPO, INCLUYE EL SUYO) ================= */}
        {!isDead && view.phase === PHASES.SANTA_PICKING && (
          <div className="phone-section">
            {view.isSanta ? (
              <>
                <h3>Elige 3 regalos para el trineo ({selectedIds.length}/3)</h3>
                <p className="muted-text">
                  Eres el Santa de Turno. Tómate el tiempo que quieras (también aparece el tuyo).
                </p>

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
                        <div className="pick-content">
                          {opt.contentType === GAME_MODES.TEXT ? (
                            <span>“{opt.text}”</span>
                          ) : (
                            <img src={opt.image} alt={opt.authorName} className="pick-thumb" />
                          )}
                          <small className="pick-author-tag">
                            {opt.authorName} {opt.isMine ? '(Tuyo)' : ''}
                          </small>
                        </div>
                        <span className="pick-check">
                          {active ? (
                            <Check size={16} strokeWidth={2.8} />
                          ) : (
                            <Plus size={16} strokeWidth={2.4} />
                          )}
                        </span>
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
                    <Flame size={18} strokeWidth={2.3} />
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
                  <Gift size={18} strokeWidth={2.3} /> Subir {selectedIds.length} regalos al trineo
                </button>
              </>
            ) : (
              <div className="phone-wait">
                <div className="phone-wait-icon icon-santa">
                  <Crown size={34} strokeWidth={2.2} />
                </div>
                <h2>{view.santaName} es Santa de Turno</h2>
                <p className="muted-text">
                  Está eligiendo 3 regalos en secreto.{' '}
                  <strong>Ahorita no tienes que hacer nada</strong> — mira la pantalla principal.
                </p>
                <div className="idle-chip">
                  <Snowflake size={16} strokeWidth={2.2} /> Esperando a Santa...
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= FASE 4: REVELACIÓN ================= */}
        {!isDead && view.phase === PHASES.REVEAL && (
          <div className="phone-wait">
            <div
              className={`phone-wait-icon ${
                view.revealStep === REVEAL_STEPS.RESULT || view.revealStep === REVEAL_STEPS.FLASH
                  ? view.lastRoundExploded
                    ? 'icon-grinch'
                    : 'icon-pine'
                  : ''
              }`}
            >
              {view.revealStep === REVEAL_STEPS.RESULT || view.revealStep === REVEAL_STEPS.FLASH ? (
                view.lastRoundExploded ? (
                  <Flame size={34} strokeWidth={2.3} />
                ) : (
                  <Sparkles size={34} strokeWidth={2.3} />
                )
              ) : (
                <Tv size={34} strokeWidth={2.2} />
              )}
            </div>
            <h2>
              {view.revealStep === REVEAL_STEPS.RESULT || view.revealStep === REVEAL_STEPS.FLASH
                ? view.lastRoundExploded
                  ? '¡Hubo carbón en el envío!'
                  : '¡Se salvó el trineo!'
                : '¡Mira la pantalla principal!'}
            </h2>
            <p className="muted-text">
              {view.revealStep === REVEAL_STEPS.RESULT
                ? '¿Sospechas de alguien? Puedes convocar una reunión abajo.'
                : 'Se están abriendo los regalos y revisando el trineo...'}
            </p>
          </div>
        )}

        {/* ================= REUNIÓN DE EMERGENCIA ================= */}
        {!isDead && view.phase === PHASES.MEETING && view.meeting && (
          <div className="phone-section">
            <div className="meeting-phone-banner">
              <Bell size={18} strokeWidth={2.4} /> Reunión convocada por {view.meeting.callerName}
            </div>
            <h3>¿A quién expulsamos del Taller?</h3>
            <TimerBar timerEnd={view.timerEnd} totalSeconds={60} />

            {view.meeting.hasVoted ? (
              <div className="phone-wait compact">
                <div className="phone-wait-icon icon-pine">
                  <Check size={32} strokeWidth={2.6} />
                </div>
                <h3>Voto registrado</h3>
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
                      <Avatar avatarId={p.avatarId} name={p.name} size="sm" />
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
                  <span>Saltar voto (no sacar a nadie)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= RESULTADO DE REUNIÓN ================= */}
        {view.phase === PHASES.MEETING_RESULT && (
          <div className="phone-wait">
            <div className="phone-wait-icon">
              <Tv size={34} strokeWidth={2.2} />
            </div>
            <h2>Mira la pantalla principal</h2>
            <p className="muted-text">Se está revelando el resultado de la votación...</p>
          </div>
        )}

        {/* ================= FIN DEL JUEGO ================= */}
        {view.phase === PHASES.GAME_OVER && (
          <div className="phone-wait">
            <div
              className={`phone-wait-icon ${
                view.winner === 'SANTA' ? 'icon-santa' : 'icon-grinch'
              }`}
            >
              {view.winner === 'SANTA' ? (
                <Crown size={34} strokeWidth={2.3} />
              ) : (
                <ShieldAlert size={34} strokeWidth={2.3} />
              )}
            </div>
            <h2>
              {view.winner === 'SANTA' ? '¡Ganó Santa!' : '¡El Grinch se robó la posada!'}
            </h2>
            <p className="muted-text">{view.winReason}</p>
            <p className="muted-text">Revisa el replay de sabotajes en la pantalla principal.</p>
          </div>
        )}

        {/* BOTÓN DE REUNIÓN DE EMERGENCIA */}
        {view.canCallMeeting && (
          <div className="meeting-footer">
            <button
              type="button"
              className={`btn-meeting ${confirmMeeting ? 'btn-meeting-confirm' : ''}`}
              onClick={handleCallMeeting}
            >
              <Bell size={18} strokeWidth={2.3} />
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
