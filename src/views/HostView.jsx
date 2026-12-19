import React, { useEffect, useRef, useState, useCallback } from 'react';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import {
  Volume2,
  VolumeX,
  Users,
  Sparkles,
  Flame,
  Bell,
  Play,
  RotateCcw,
  Bot,
  Trash2,
  ArrowRight,
  ShieldAlert,
  Crown,
  Gift,
  Star,
  Check,
  PenLine,
  Vote,
  Search,
  Lock,
  ScrollText,
  ArrowLeft,
  Clock,
} from 'lucide-react';
import { AVATARS, BOT_NAMES, BOT_ANSWERS, shuffle } from '../data/gameData';
import {
  PHASES,
  createInitialState,
  assignRoles,
  startWritingRound,
  startSantaVote,
  resolveSantaVote,
  getSantaCandidates,
  finalizeSantaPick,
  checkScoreWinner,
  startMeeting,
  resolveMeetingVotes,
  continueAfterMeeting,
  buildPlayerView,
  getGrinchCount,
} from '../engine/gameLogic';
import { createHostNetwork, generateRoomCode } from '../engine/peerNetwork';
import { soundFX } from '../utils/sound';
import { Avatar } from '../components/Avatar';
import { TimerBar } from '../components/TimerBar';
import {
  HangingOrnaments,
  WinterLandscape,
  GiftBoxIcon,
} from '../components/FestiveArt';

export function HostView({ onBack }) {
  const [roomCode] = useState(() => generateRoomCode());
  const [state, setState] = useState(() => createInitialState(roomCode));
  const [qrUrl, setQrUrl] = useState('');
  const [netStatus, setNetStatus] = useState('INICIANDO');
  const [muted, setMuted] = useState(false);
  const [forcedGrinchIds, setForcedGrinchIds] = useState([]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const netRef = useRef(null);

  const broadcastState = useCallback((nextState) => {
    const net = netRef.current;
    if (!net) return;
    nextState.players.forEach((p) => {
      if (!p.isBot) {
        const view = buildPlayerView(nextState, p.id);
        if (view) {
          net.sendTo(p.id, { type: 'STATE', state: view });
        }
      }
    });
  }, []);

  const updateState = useCallback(
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        broadcastState(next);
        return next;
      });
    },
    [broadcastState]
  );

  const joinLink = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
  useEffect(() => {
    QRCode.toDataURL(joinLink, {
      width: 260,
      margin: 2,
      color: { dark: '#0F294A', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [joinLink]);

  useEffect(() => {
    const net = createHostNetwork(roomCode, {
      onReady: () => setNetStatus('LISTO'),
      onError: (err) => {
        console.error('Host Peer error:', err);
        setNetStatus('ERROR');
      },
      onDisconnect: (playerId) => {
        updateState((prev) => ({
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, connected: false } : p
          ),
        }));
      },
      onMessage: (msg, conn) => {
        const current = stateRef.current;

        if (msg.type === 'JOIN') {
          const { playerId, name, avatarId } = msg;
          const cleanName = (name || 'Invitado').trim().slice(0, 16);
          const existing = current.players.find((p) => p.id === playerId);

          if (existing) {
            updateState((prev) => ({
              ...prev,
              players: prev.players.map((p) =>
                p.id === playerId
                  ? {
                      ...p,
                      connected: true,
                      name: prev.phase === PHASES.LOBBY ? cleanName : p.name,
                      avatarId: prev.phase === PHASES.LOBBY ? avatarId || p.avatarId : p.avatarId,
                    }
                  : p
              ),
            }));
            return;
          }

          if (current.phase !== PHASES.LOBBY) {
            conn.send({
              type: 'JOIN_ERROR',
              message: 'La partida ya comenzó. Espera a la siguiente ronda.',
            });
            return;
          }

          soundFX.join();
          const newPlayer = {
            id: playerId,
            name: cleanName,
            avatarId: avatarId || AVATARS[current.players.length % AVATARS.length].id,
            role: null,
            alive: true,
            isBot: false,
            connected: true,
            usedMeeting: false,
          };

          updateState((prev) => ({
            ...prev,
            players: [...prev.players, newPlayer],
          }));
          return;
        }

        if (msg.type === 'SUBMIT_GIFT') {
          if (current.phase !== PHASES.WRITING) return;
          const player = current.players.find((p) => p.id === msg.playerId);
          if (!player || !player.alive) return;
          if (current.submissions.some((s) => s.playerId === msg.playerId)) return;

          const text = String(msg.text || '').trim().slice(0, 70);
          if (!text) return;

          const hasCoal = player.role === 'grinch' ? Boolean(msg.hasCoal) : false;
          soundFX.pop();

          updateState((prev) => {
            if (prev.phase !== PHASES.WRITING) return prev;
            if (prev.submissions.some((s) => s.playerId === msg.playerId)) return prev;
            const nextSubs = [
              ...prev.submissions,
              {
                id: `sub-${msg.playerId}-${prev.round}`,
                playerId: msg.playerId,
                text,
                hasCoal,
              },
            ];
            const aliveCount = prev.players.filter((p) => p.alive).length;
            const nextState = { ...prev, submissions: nextSubs };
            if (nextSubs.length >= aliveCount) {
              return startSantaVote(nextState);
            }
            return nextState;
          });
          return;
        }

        if (msg.type === 'VOTE_SANTA') {
          if (current.phase !== PHASES.SANTA_VOTE) return;
          const voter = current.players.find((p) => p.id === msg.playerId);
          if (!voter || !voter.alive) return;
          soundFX.pop();

          updateState((prev) => {
            if (prev.phase !== PHASES.SANTA_VOTE) return prev;
            const nextVotes = { ...(prev.santaVotes || {}), [msg.playerId]: msg.targetId };
            const aliveCount = prev.players.filter((p) => p.alive).length;
            const nextState = { ...prev, santaVotes: nextVotes };
            if (Object.keys(nextVotes).length >= aliveCount) {
              return resolveSantaVote(nextState);
            }
            return nextState;
          });
          return;
        }

        if (msg.type === 'SANTA_PICK') {
          if (current.phase !== PHASES.SANTA_PICKING) return;
          if (msg.playerId !== current.santaId) return;
          soundFX.pop();
          updateState((prev) =>
            finalizeSantaPick(prev, msg.selectedIds || [], Boolean(msg.santaAddedCoal))
          );
          return;
        }

        if (msg.type === 'CALL_MEETING') {
          soundFX.alarm();
          updateState((prev) => startMeeting(prev, msg.playerId));
          return;
        }

        if (msg.type === 'CAST_VOTE') {
          if (current.phase !== PHASES.MEETING) return;
          const voter = current.players.find((p) => p.id === msg.playerId);
          if (!voter || !voter.alive) return;
          soundFX.pop();

          updateState((prev) => {
            if (prev.phase !== PHASES.MEETING || !prev.meeting) return prev;
            const nextVotes = { ...prev.meeting.votes, [msg.playerId]: msg.targetId };
            const aliveCount = prev.players.filter((p) => p.alive).length;
            const nextState = {
              ...prev,
              meeting: { ...prev.meeting, votes: nextVotes },
            };
            if (Object.keys(nextVotes).length >= aliveCount) {
              return resolveMeetingVotes(nextState);
            }
            return nextState;
          });
        }
      },
    });

    netRef.current = net;
    return () => {
      net.destroy();
      netRef.current = null;
    };
  }, [roomCode, updateState]);

  useEffect(() => {
    if (!state.timerEnd) return;
    const msLeft = state.timerEnd - Date.now();
    const timer = setTimeout(() => {
      const cur = stateRef.current;
      if (cur.phase === PHASES.ROLE_REVEAL) {
        updateState((prev) => startWritingRound(prev));
      } else if (cur.phase === PHASES.WRITING) {
        updateState((prev) => startSantaVote(prev));
      } else if (cur.phase === PHASES.SANTA_VOTE) {
        updateState((prev) => resolveSantaVote(prev));
      } else if (cur.phase === PHASES.MEETING) {
        updateState((prev) => resolveMeetingVotes(prev));
      }
    }, Math.max(0, msLeft));

    return () => clearTimeout(timer);
  }, [state.phase, state.timerEnd, updateState]);

  useEffect(() => {
    if (state.phase !== PHASES.REVEAL) return;
    if (state.revealStep === 'SHOW_GIFTS') {
      const t = setTimeout(() => {
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: 'SCANNING' } : prev
        );
      }, 4800);
      return () => clearTimeout(t);
    }
    if (state.revealStep === 'SCANNING') {
      const t = setTimeout(() => {
        const exploded = stateRef.current.lastRoundExploded;
        if (exploded) {
          soundFX.explosion();
        } else {
          soundFX.santaChime();
          confetti({ particleCount: 95, spread: 75, origin: { y: 0.6 } });
        }
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: 'RESULT' } : prev
        );
      }, 2400);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.revealStep, updateState]);

  useEffect(() => {
    if (state.phase !== PHASES.GAME_OVER) return;
    if (state.winner === 'SANTA') {
      soundFX.victorySanta();
      confetti({ particleCount: 160, spread: 100, origin: { y: 0.55 } });
    } else {
      soundFX.victoryGrinch();
    }
  }, [state.phase, state.winner]);

  useEffect(() => {
    const bots = state.players.filter((p) => p.isBot && p.alive);
    if (bots.length === 0) return;

    if (state.phase === PHASES.WRITING) {
      const pendingBots = bots.filter(
        (b) => !state.submissions.some((s) => s.playerId === b.id)
      );
      if (pendingBots.length === 0) return;
      const timers = pendingBots.map((bot, idx) =>
        setTimeout(() => {
          const text = BOT_ANSWERS[Math.floor(Math.random() * BOT_ANSWERS.length)];
          const hasCoal = bot.role === 'grinch' && Math.random() < 0.7;
          updateState((prev) => {
            if (prev.phase !== PHASES.WRITING) return prev;
            if (prev.submissions.some((s) => s.playerId === bot.id)) return prev;
            const nextSubs = [
              ...prev.submissions,
              { id: `sub-${bot.id}-${prev.round}`, playerId: bot.id, text, hasCoal },
            ];
            const aliveCount = prev.players.filter((p) => p.alive).length;
            const nextState = { ...prev, submissions: nextSubs };
            return nextSubs.length >= aliveCount ? startSantaVote(nextState) : nextState;
          });
        }, 1200 + idx * 700)
      );
      return () => timers.forEach(clearTimeout);
    }

    if (state.phase === PHASES.SANTA_VOTE) {
      const unvotedBots = bots.filter((b) => !state.santaVotes?.[b.id]);
      if (unvotedBots.length === 0) return;
      const timers = unvotedBots.map((bot, idx) =>
        setTimeout(() => {
          updateState((prev) => {
            if (prev.phase !== PHASES.SANTA_VOTE) return prev;
            if (prev.santaVotes?.[bot.id]) return prev;
            const alive = prev.players.filter((p) => p.alive);
            if (alive.length === 0) return prev;
            const target = alive[Math.floor(Math.random() * alive.length)];
            const nextVotes = { ...(prev.santaVotes || {}), [bot.id]: target.id };
            const nextState = { ...prev, santaVotes: nextVotes };
            return Object.keys(nextVotes).length >= alive.length
              ? resolveSantaVote(nextState)
              : nextState;
          });
        }, 1100 + idx * 450)
      );
      return () => timers.forEach(clearTimeout);
    }

    if (state.phase === PHASES.SANTA_PICKING) {
      const santaBot = bots.find((b) => b.id === state.santaId);
      if (!santaBot) return;
      const t = setTimeout(() => {
        const cur = stateRef.current;
        if (cur.phase !== PHASES.SANTA_PICKING) return;
        const candidates = shuffle(getSantaCandidates(cur));
        const picked = candidates.slice(0, 3).map((c) => c.id);
        const addCoal = santaBot.role === 'grinch' && Math.random() < 0.65;
        updateState((prev) => finalizeSantaPick(prev, picked, addCoal));
      }, 3200);
      return () => clearTimeout(t);
    }

    if (state.phase === PHASES.MEETING && state.meeting) {
      const unvotedBots = bots.filter((b) => !state.meeting.votes[b.id]);
      if (unvotedBots.length === 0) return;
      const timers = unvotedBots.map((bot, idx) =>
        setTimeout(() => {
          updateState((prev) => {
            if (prev.phase !== PHASES.MEETING || !prev.meeting) return prev;
            if (prev.meeting.votes[bot.id]) return prev;
            const others = prev.players.filter((p) => p.alive && p.id !== bot.id);
            const target =
              Math.random() < 0.35 || others.length === 0
                ? 'SKIP'
                : others[Math.floor(Math.random() * others.length)].id;
            const nextVotes = { ...prev.meeting.votes, [bot.id]: target };
            const aliveCount = prev.players.filter((p) => p.alive).length;
            const nextState = { ...prev, meeting: { ...prev.meeting, votes: nextVotes } };
            return Object.keys(nextVotes).length >= aliveCount
              ? resolveMeetingVotes(nextState)
              : nextState;
          });
        }, 1800 + idx * 600)
      );
      return () => timers.forEach(clearTimeout);
    }
  }, [
    state.phase,
    state.round,
    state.santaId,
    state.players,
    state.submissions,
    state.santaVotes,
    state.meeting,
    updateState,
  ]);

  const addBot = () => {
    const usedNames = new Set(state.players.map((p) => p.name));
    const availableName =
      BOT_NAMES.find((n) => !usedNames.has(n)) || `Bot #${state.players.length + 1}`;
    const avatar = AVATARS[state.players.length % AVATARS.length];
    soundFX.join();
    updateState((prev) => ({
      ...prev,
      players: [
        ...prev.players,
        {
          id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: availableName,
          avatarId: avatar.id,
          role: null,
          alive: true,
          isBot: true,
          connected: true,
          usedMeeting: false,
        },
      ],
    }));
  };

  const removePlayer = (id) => {
    setForcedGrinchIds((prev) => prev.filter((x) => x !== id));
    updateState((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== id),
    }));
  };

  const toggleForcedGrinch = (id) => {
    setForcedGrinchIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const startGame = () => {
    if (state.players.length < 4) return;
    soundFX.santaChime();
    updateState((prev) => assignRoles(prev, forcedGrinchIds));
  };

  const nextRoundFromReveal = () => {
    updateState((prev) => {
      const checked = checkScoreWinner(prev);
      if (checked.phase === PHASES.GAME_OVER) return checked;
      return startWritingRound(checked);
    });
  };

  const resetToLobby = () => {
    updateState((prev) => ({
      ...createInitialState(prev.roomCode),
      settings: prev.settings,
      players: prev.players.map((p) => ({
        ...p,
        role: null,
        alive: true,
        usedMeeting: false,
      })),
    }));
  };

  const santaPlayer = state.players.find((p) => p.id === state.santaId);
  const chosenGifts = state.selectedSubmissionIds
    .map((id) => state.submissions.find((s) => s.id === id))
    .filter(Boolean);
  const alivePlayers = state.players.filter((p) => p.alive);
  const grinchCountPreview = getGrinchCount(state.players.length, state.settings.grinchCount);

  return (
    <div
      className={`host-shell ${
        state.phase === PHASES.REVEAL &&
        state.revealStep === 'RESULT' &&
        state.lastRoundExploded
          ? 'bg-grinch-alert'
          : ''
      } ${state.phase === PHASES.MEETING ? 'bg-meeting-alert' : ''}`}
    >
      <div className="snow-layer" aria-hidden="true" />
      <HangingOrnaments />
      <WinterLandscape />

      <header className="host-topbar">
        <div className="topbar-left">
          <button className="btn-ghost btn-sm" onClick={onBack}>
            <ArrowLeft size={16} strokeWidth={2.3} /> Inicio
          </button>
          <span className="brand-pill">
            <Gift size={16} strokeWidth={2.2} /> El Taller Saboteado
          </span>
          <span className="code-pill">SALA {roomCode}</span>
        </div>

        {state.phase !== PHASES.LOBBY && (
          <div className="scoreboard-pill">
            <div className="score-side santa-side">
              <span>Santa</span>
              <div className="score-dots">
                {Array.from({ length: state.targetScore }).map((_, i) => (
                  <span
                    key={i}
                    className={`score-pip ${i < state.santaScore ? 'filled-santa' : ''}`}
                  >
                    <Star size={13} strokeWidth={2.5} fill={i < state.santaScore ? 'currentColor' : 'none'} />
                  </span>
                ))}
              </div>
            </div>
            <div className="score-divider">Ronda {state.round || 1}</div>
            <div className="score-side grinch-side">
              <div className="score-dots">
                {Array.from({ length: state.targetScore }).map((_, i) => (
                  <span
                    key={i}
                    className={`score-pip ${i < state.grinchScore ? 'filled-grinch' : ''}`}
                  >
                    <Flame size={13} strokeWidth={2.5} fill={i < state.grinchScore ? 'currentColor' : 'none'} />
                  </span>
                ))}
              </div>
              <span>Grinch</span>
            </div>
          </div>
        )}

        <div className="topbar-right">
          <button
            className="btn-ghost btn-icon"
            onClick={() => setMuted(soundFX.toggleMute())}
            title={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? <VolumeX size={20} strokeWidth={2.2} /> : <Volume2 size={20} strokeWidth={2.2} />}
          </button>
        </div>
      </header>

      <main className="host-main">
        {/* ================= LOBBY ================= */}
        {state.phase === PHASES.LOBBY && (
          <div className="lobby-grid phase-enter" key="lobby">
            <section className="snow-card qr-panel">
              <div className={`status-pill ${netStatus === 'LISTO' ? '' : 'status-pill-warn'}`}>
                <span className={`dot ${netStatus === 'LISTO' ? 'dot-green' : 'dot-amber'}`} />
                {netStatus === 'LISTO' ? 'Sala lista en línea' : 'Conectando sala...'}
              </div>
              <h1 className="hero-title">Únete desde tu celular</h1>
              <p className="muted-text">Escanea el QR o ingresa este código en tu navegador:</p>

              <div className="room-tiles" aria-label={`Código de sala ${roomCode}`}>
                {roomCode.split('').map((ch, idx) => (
                  <span key={idx} className="room-tile">
                    {ch}
                  </span>
                ))}
              </div>

              {qrUrl && (
                <div className="qr-frame">
                  <img src={qrUrl} alt="Código QR de la sala" />
                </div>
              )}

              <div className="join-url-box">{joinLink}</div>
            </section>

            <section className="snow-card players-panel">
              <div className="panel-header">
                <div>
                  <h2>
                    <Users size={22} strokeWidth={2.3} /> Invitados ({state.players.length})
                  </h2>
                  <p className="muted-text">
                    Mínimo 4 jugadores · Habrá <strong>{grinchCountPreview} Grinch</strong> secreto
                    {grinchCountPreview > 1 ? 's' : ''}
                  </p>
                </div>
                <button className="btn-secondary btn-sm" onClick={addBot}>
                  <Bot size={16} strokeWidth={2.2} /> + Bot de prueba
                </button>
              </div>

              {state.players.length === 0 ? (
                <div className="empty-lobby">
                  <GiftBoxIcon size={54} />
                  <strong>Esperando a que lleguen los duendes...</strong>
                  <span className="muted-text">
                    Escanea el QR o agrega bots de prueba para simular una partida ahora mismo.
                  </span>
                </div>
              ) : (
                <div className="player-grid">
                  {state.players.map((p) => {
                    const isForced = forcedGrinchIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        className={`player-chip ${!p.connected ? 'chip-offline' : ''} ${
                          isForced ? 'chip-forced-grinch' : ''
                        }`}
                      >
                        <Avatar avatarId={p.avatarId} name={p.name} size="md" />
                        <div className="player-chip-info">
                          <strong>{p.name}</strong>
                          <span>
                            {isForced
                              ? 'Grinch (prueba)'
                              : p.isBot
                              ? 'Bot de prueba'
                              : p.connected
                              ? 'Listo'
                              : 'Reconectando'}
                          </span>
                        </div>
                        <button
                          className={`chip-grinch-btn ${isForced ? 'chip-grinch-active' : ''}`}
                          onClick={() => toggleForcedGrinch(p.id)}
                          title={
                            isForced
                              ? 'Quitar como Grinch fijo'
                              : 'Forzar como Grinch (solo pruebas)'
                          }
                        >
                          <Flame size={15} strokeWidth={2.3} />
                        </button>
                        <button
                          className="chip-remove"
                          onClick={() => removePlayer(p.id)}
                          title="Quitar jugador"
                        >
                          <Trash2 size={15} strokeWidth={2.2} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="lobby-settings">
                <label>
                  <span>Meta de puntos</span>
                  <select
                    value={state.settings.targetScore}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, targetScore: Number(e.target.value) },
                      }))
                    }
                  >
                    <option value={3}>3 puntos (Rápida)</option>
                    <option value={4}>4 puntos (Larga)</option>
                  </select>
                </label>

                <label>
                  <span>Grinches</span>
                  <select
                    value={state.settings.grinchCount}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          grinchCount:
                            e.target.value === 'auto' ? 'auto' : Number(e.target.value),
                        },
                      }))
                    }
                  >
                    <option value="auto">Automático (1 o 2)</option>
                    <option value={1}>Siempre 1 Grinch</option>
                    <option value={2}>2 Grinches (6+ jug.)</option>
                  </select>
                </label>

                <label>
                  <span>Tiempo para escribir</span>
                  <select
                    value={state.settings.writingSeconds}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, writingSeconds: Number(e.target.value) },
                      }))
                    }
                  >
                    <option value={35}>35 segundos</option>
                    <option value={45}>45 segundos</option>
                    <option value={60}>60 segundos</option>
                  </select>
                </label>
              </div>

              <button
                className="btn-primary btn-xl"
                disabled={state.players.length < 4}
                onClick={startGame}
              >
                <Play size={20} strokeWidth={2.4} />
                {state.players.length < 4
                  ? `Faltan ${4 - state.players.length} jugadores para empezar`
                  : 'Empezar Posada'}
              </button>
            </section>
          </div>
        )}

        {/* ================= REVELACIÓN DE ROLES ================= */}
        {state.phase === PHASES.ROLE_REVEAL && (
          <div className="center-stage snow-card phase-enter" key="roles">
            <div className="stage-icon-circle">
              <Lock size={38} strokeWidth={2.2} />
            </div>
            <h1 className="stage-title">Roles secretos repartidos</h1>
            <p className="stage-subtitle">
              Revisa tu celular en privado para saber si eres <strong>Duende de Santa</strong> o{' '}
              <strong>El Grinch</strong>. Que nadie vea tu pantalla.
            </p>
            <TimerBar timerEnd={state.timerEnd} totalSeconds={9} />
            <button
              className="btn-primary btn-lg"
              onClick={() => updateState((prev) => startWritingRound(prev))}
            >
              Comenzar Ronda 1 <ArrowRight size={20} strokeWidth={2.3} />
            </button>
          </div>
        )}

        {/* ================= FASE 1: ESCRIBIR REGALO ================= */}
        {state.phase === PHASES.WRITING && (
          <div className="stage-column phase-enter" key={`writing-${state.round}`}>
            <div className="prompt-card snow-card">
              <GiftBoxIcon size={50} />
              <h1 className="prompt-text">“{state.currentPrompt}”</h1>
              <p className="muted-text">
                Escribe un regalo gracioso en tu celular. El Grinch decide en secreto si esconde carbón.
              </p>
              <TimerBar
                timerEnd={state.timerEnd}
                totalSeconds={state.settings.writingSeconds}
                onTickLow={() => soundFX.tick()}
              />
            </div>

            <div className="progress-roster">
              {alivePlayers.map((p) => {
                const done = state.submissions.some((s) => s.playerId === p.id);
                return (
                  <div key={p.id} className={`roster-pill ${done ? 'roster-done' : ''}`}>
                    <Avatar avatarId={p.avatarId} name={p.name} size="sm" />
                    <span>{p.name}</span>
                    {done ? (
                      <Check size={16} strokeWidth={2.8} />
                    ) : (
                      <PenLine size={15} strokeWidth={2.2} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= FASE 1.5: VOTACIÓN SECRETA DE SANTA ================= */}
        {state.phase === PHASES.SANTA_VOTE && (
          <div className="center-stage snow-card phase-enter" key={`svote-${state.round}`}>
            <div className="stage-icon-circle stage-icon-gold">
              <Vote size={38} strokeWidth={2.2} />
            </div>
            <h1 className="stage-title">¿Quién será el Santa de Turno?</h1>
            <p className="stage-subtitle">
              Vota en secreto desde tu celular por alguien en quien confíes para elegir los 3
              regalos. <strong>Nadie ve los votos de nadie.</strong>
            </p>
            <TimerBar
              timerEnd={state.timerEnd}
              totalSeconds={state.settings.santaVoteSeconds || 25}
              onTickLow={() => soundFX.tick()}
            />
            <div className="vote-counter-box">
              <Vote size={20} strokeWidth={2.3} />
              <span>
                <strong>{Object.keys(state.santaVotes || {}).length}</strong> de{' '}
                <strong>{alivePlayers.length}</strong> votos secretos recibidos
              </span>
            </div>
            <button
              className="btn-secondary"
              onClick={() => updateState((prev) => resolveSantaVote(prev))}
            >
              Cerrar votación ahora
            </button>
          </div>
        )}

        {/* ================= FASE 2: SANTA ELIGE 3 (SIN LÍMITE DE TIEMPO) ================= */}
        {state.phase === PHASES.SANTA_PICKING && (
          <div className="center-stage snow-card phase-enter" key={`spick-${state.round}`}>
            <div className="santa-spotlight">
              <Avatar avatarId={santaPlayer?.avatarId} name={santaPlayer?.name} size="xl" />
              <div className="santa-hat-badge">
                <Crown size={22} strokeWidth={2.4} />
              </div>
            </div>
            <h1 className="stage-title">{santaPlayer?.name} es el Santa de Turno</h1>
            <p className="stage-subtitle">
              Está leyendo todas las respuestas en secreto para subir las{' '}
              <strong>3 mejores</strong> al trineo. Sin límite de tiempo.
            </p>
            <div className="tip-pill">
              <Bell size={16} strokeWidth={2.2} /> En cualquier momento puedes tocar{' '}
              <strong>Convocar Reunión</strong> en tu celular.
            </div>
          </div>
        )}

        {/* ================= FASE 3: REVELACIÓN EN TV ================= */}
        {state.phase === PHASES.REVEAL && (
          <div className="stage-column phase-enter" key={`reveal-${state.round}`}>
            <div className="reveal-header">
              <h2 className="prompt-mini">
                Elegidos por {santaPlayer?.name}: “{state.currentPrompt}”
              </h2>
            </div>

            <div className="gifts-trio">
              {chosenGifts.map((sub, idx) => {
                const author = state.players.find((p) => p.id === sub.playerId);
                return (
                  <div
                    key={sub.id}
                    className={`gift-card snow-card ${
                      state.revealStep === 'SCANNING' ? 'card-scanning' : ''
                    } ${
                      state.revealStep === 'RESULT'
                        ? state.lastRoundExploded
                          ? 'card-exploded'
                          : 'card-clean'
                        : ''
                    }`}
                  >
                    <div className="gift-num">
                      <Gift size={16} strokeWidth={2.4} /> Regalo {idx + 1}
                    </div>
                    <p className="gift-quote">“{sub.text}”</p>
                    <div className="gift-author">
                      <Avatar avatarId={author?.avatarId} name={author?.name} size="sm" />
                      <span>{author?.name}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {state.revealStep === 'SHOW_GIFTS' && (
              <div className="reveal-banner banner-neutral">
                <Sparkles size={20} strokeWidth={2.3} /> Subiendo los 3 regalos al trineo...
              </div>
            )}

            {state.revealStep === 'SCANNING' && (
              <div className="reveal-banner banner-scanning">
                <Search size={20} strokeWidth={2.4} /> Escaneando el trineo en busca de carbón...
              </div>
            )}

            {state.revealStep === 'RESULT' && (
              <div
                className={`result-panel snow-card phase-enter ${
                  state.lastRoundExploded ? 'result-grinch' : 'result-santa'
                }`}
              >
                {state.lastRoundExploded ? (
                  <>
                    <div className="result-headline">
                      <Flame size={32} strokeWidth={2.4} /> ¡Había carbón en el trineo! (+1 Grinch)
                    </div>
                    <p className="suspect-line">
                      <strong>Sospechosos de este envío:</strong>{' '}
                      {[
                        ...chosenGifts.map(
                          (g) => state.players.find((p) => p.id === g.playerId)?.name
                        ),
                        `${santaPlayer?.name} (Santa)`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="result-headline">
                      <Sparkles size={32} strokeWidth={2.4} /> ¡Envío limpio para Santa! (+1 Santa)
                    </div>
                    <p className="suspect-line">
                      Los 3 regalos llegaron perfectos. ¿Todos eran inocentes o el Grinch se aguantó?
                    </p>
                  </>
                )}

                <div className="result-actions">
                  <button className="btn-primary btn-lg" onClick={nextRoundFromReveal}>
                    {state.santaScore >= state.targetScore ||
                    state.grinchScore >= state.targetScore
                      ? 'Ver Ganador'
                      : 'Siguiente Ronda'}{' '}
                    <ArrowRight size={19} strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= REUNIÓN DE EMERGENCIA ================= */}
        {state.phase === PHASES.MEETING && state.meeting && (
          <div className="center-stage snow-card phase-enter" key="meeting">
            <div className="meeting-siren">
              <Bell size={26} strokeWidth={2.5} /> ¡Reunión de Emergencia!
            </div>
            <h1 className="stage-title">Convocada por {state.meeting.callerName}</h1>
            <p className="stage-subtitle">
              Discutan en vivo y voten en su celular a quién expulsar del Taller (o elijan Saltar).
            </p>

            <TimerBar
              timerEnd={state.timerEnd}
              totalSeconds={state.settings.meetingSeconds}
              onTickLow={() => soundFX.tick()}
            />

            <div className="progress-roster">
              {alivePlayers.map((p) => {
                const voted = Boolean(state.meeting.votes[p.id]);
                return (
                  <div key={p.id} className={`roster-pill ${voted ? 'roster-done' : ''}`}>
                    <Avatar avatarId={p.avatarId} name={p.name} size="sm" />
                    <span>{p.name}</span>
                    {voted ? <Check size={16} strokeWidth={2.8} /> : <Clock size={15} strokeWidth={2.2} />}
                  </div>
                );
              })}
            </div>

            <button
              className="btn-secondary"
              onClick={() => updateState((prev) => resolveMeetingVotes(prev))}
            >
              Cerrar votación ahora
            </button>
          </div>
        )}

        {/* ================= RESULTADO DE REUNIÓN ================= */}
        {state.phase === PHASES.MEETING_RESULT && state.meeting?.result && (
          <div className="center-stage snow-card phase-enter" key="meeting-res">
            {state.meeting.result.skipped ? (
              <>
                <div className="stage-icon-circle stage-icon-gold">
                  <Vote size={38} strokeWidth={2.2} />
                </div>
                <h1 className="stage-title">Nadie fue expulsado</h1>
                <p className="stage-subtitle">Hubo empate o la mayoría decidió saltar el voto.</p>
              </>
            ) : (
              <>
                <div
                  className={`stage-icon-circle ${
                    state.meeting.result.expelledRole === 'grinch' ? 'stage-icon-pine' : ''
                  }`}
                >
                  <ShieldAlert size={38} strokeWidth={2.2} />
                </div>
                <h1 className="stage-title">
                  {state.meeting.result.expelledName} salió del Taller
                </h1>
                <p
                  className={`role-verdict ${
                    state.meeting.result.expelledRole === 'grinch'
                      ? 'verdict-grinch'
                      : 'verdict-elf'
                  }`}
                >
                  {state.meeting.result.expelledRole === 'grinch'
                    ? '¡Sí era el Grinch!'
                    : 'No era el Grinch… era un Duende inocente.'}
                </p>
              </>
            )}

            <div className="tally-list">
              {Object.entries(state.meeting.result.tally).map(([targetId, count]) => {
                const targetName =
                  targetId === 'SKIP'
                    ? 'Saltar voto'
                    : state.players.find((p) => p.id === targetId)?.name || 'Jugador';
                return (
                  <div key={targetId} className="tally-pill">
                    <span>{targetName}</span>
                    <strong>
                      {count} {count === 1 ? 'voto' : 'votos'}
                    </strong>
                  </div>
                );
              })}
            </div>

            <button
              className="btn-primary btn-lg"
              onClick={() => updateState((prev) => continueAfterMeeting(prev))}
            >
              Continuar <ArrowRight size={20} strokeWidth={2.3} />
            </button>
          </div>
        )}

        {/* ================= FIN DEL JUEGO + REPLAY ================= */}
        {state.phase === PHASES.GAME_OVER && (
          <div className="gameover-layout phase-enter" key="gameover">
            <section className="snow-card winner-hero">
              <div className="winner-crown">
                <Crown size={40} strokeWidth={2.3} />
              </div>
              <h1 className="winner-title">
                {state.winner === 'SANTA'
                  ? '¡Ganó Santa y los Duendes!'
                  : '¡El Grinch se robó la posada!'}
              </h1>
              <p className="stage-subtitle">{state.winReason}</p>

              <div className="grinch-reveal-box">
                <span>
                  <ShieldAlert size={18} strokeWidth={2.3} /> El Grinch secreto era:
                </span>
                <div className="grinch-reveal-list">
                  {state.players
                    .filter((p) => p.role === 'grinch')
                    .map((g) => (
                      <div key={g.id} className="grinch-reveal-chip">
                        <Avatar avatarId={g.avatarId} name={g.name} size="md" />
                        <strong>{g.name}</strong>
                      </div>
                    ))}
                </div>
              </div>

              <button className="btn-primary btn-xl" onClick={resetToLobby}>
                <RotateCcw size={20} strokeWidth={2.4} /> Jugar otra vez
              </button>
            </section>

            <section className="snow-card replay-panel">
              <h2>
                <ScrollText size={22} strokeWidth={2.3} /> Replay de Sabotajes
              </h2>
              {state.history.length === 0 ? (
                <p className="muted-text">La partida terminó antes de completar envíos.</p>
              ) : (
                <div className="replay-list">
                  {state.history.map((h) => {
                    const sName = state.players.find((p) => p.id === h.santaId)?.name || 'Santa';
                    return (
                      <div key={h.round} className="replay-item">
                        <div className="replay-item-top">
                          <strong>
                            Ronda {h.round} · Santa: {sName}
                            {h.santaAddedCoal ? ' (Saboteó como Santa)' : ''}
                          </strong>
                          <span className={`badge ${h.exploded ? 'badge-grinch' : 'badge-santa'}`}>
                            {h.exploded ? 'Explotó' : 'Limpio'}
                          </span>
                        </div>
                        <ul className="replay-gifts">
                          {h.chosen.map((c, idx) => {
                            const aName =
                              state.players.find((p) => p.id === c.playerId)?.name || 'Jugador';
                            return (
                              <li key={idx} className={c.hasCoal ? 'replay-coal' : ''}>
                                <strong>{aName}:</strong> “{c.text}”
                                {c.hasCoal && <span className="coal-tag">Metió carbón</span>}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
