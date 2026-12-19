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
  ArrowLeft,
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
  Clock,
  ChevronLeft,
  ChevronRight,
  Palette,
  Camera,
  Type,
} from 'lucide-react';
import {
  GAME_MODES,
  MODE_META,
  BOT_NAMES,
  BOT_ANSWERS,
  generateBotArtwork,
  shuffle,
} from '../data/gameData';
import {
  PHASES,
  REVEAL_STEPS,
  createInitialState,
  assignRoles,
  startWritingRound,
  startShowcase,
  startSantaVote,
  resolveSantaVote,
  getSantaCandidates,
  finalizeSantaPick,
  applyRevealScore,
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
  SantaCharacter,
  GrinchCharacter,
} from '../components/FestiveArt';

function ModeIcon({ mode, size = 18 }) {
  if (mode === GAME_MODES.DRAW) return <Palette size={size} strokeWidth={2.3} />;
  if (mode === GAME_MODES.PHOTO) return <Camera size={size} strokeWidth={2.3} />;
  return <Type size={size} strokeWidth={2.3} />;
}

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
        console.error('Host network error:', err);
        setNetStatus('ERROR');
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
            avatarId: avatarId || '',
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

          const contentType = current.mode;
          const text = contentType === GAME_MODES.TEXT ? String(msg.text || '').trim().slice(0, 70) : '';
          const image = contentType !== GAME_MODES.TEXT ? String(msg.image || '') : '';
          if (contentType === GAME_MODES.TEXT && !text) return;
          if (contentType !== GAME_MODES.TEXT && !image) return;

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
                contentType: prev.mode,
                text,
                image,
                hasCoal,
              },
            ];
            const aliveCount = prev.players.filter((p) => p.alive).length;
            const nextState = { ...prev, submissions: nextSubs };
            if (nextSubs.length >= aliveCount) {
              return startShowcase(nextState);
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

  // Navegación con flechas del teclado durante SHOWCASE
  useEffect(() => {
    if (state.phase !== PHASES.SHOWCASE) return;
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setState((prev) => {
          if (prev.phase !== PHASES.SHOWCASE) return prev;
          if (prev.showcaseIndex < prev.submissions.length - 1) {
            soundFX.pop();
            return { ...prev, showcaseIndex: prev.showcaseIndex + 1 };
          }
          return prev;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setState((prev) => {
          if (prev.phase !== PHASES.SHOWCASE) return prev;
          if (prev.showcaseIndex > 0) {
            soundFX.pop();
            return { ...prev, showcaseIndex: prev.showcaseIndex - 1 };
          }
          return prev;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.phase]);

  // Temporizadores automáticos de fases
  useEffect(() => {
    if (!state.timerEnd) return;
    const msLeft = state.timerEnd - Date.now();
    const timer = setTimeout(() => {
      const cur = stateRef.current;
      if (cur.phase === PHASES.ROLE_REVEAL) {
        updateState((prev) => startWritingRound(prev));
      } else if (cur.phase === PHASES.WRITING) {
        updateState((prev) => startShowcase(prev));
      } else if (cur.phase === PHASES.SANTA_VOTE) {
        updateState((prev) => resolveSantaVote(prev));
      } else if (cur.phase === PHASES.MEETING) {
        updateState((prev) => resolveMeetingVotes(prev));
      }
    }, Math.max(0, msLeft));

    return () => clearTimeout(timer);
  }, [state.phase, state.timerEnd, updateState]);

  // Secuencia cinematográfica de REVEAL:
  // OPEN_0 (todos cerrados) -> OPEN_1 -> OPEN_2 -> OPEN_3 -> SUSPENSE (rojo/verde) -> BLACKOUT (1.2s negro + audio) -> FLASH (cortinilla) -> RESULT
  useEffect(() => {
    if (state.phase !== PHASES.REVEAL) return;
    const totalGifts = state.selectedSubmissionIds.length;

    if (state.revealStep === REVEAL_STEPS.OPEN_0) {
      const t = setTimeout(() => {
        const nextStep = totalGifts >= 1 ? REVEAL_STEPS.OPEN_1 : REVEAL_STEPS.SUSPENSE;
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: nextStep } : prev
        );
      }, 1300);
      return () => clearTimeout(t);
    }

    if (state.revealStep === REVEAL_STEPS.OPEN_1) {
      soundFX.giftPop();
      const t = setTimeout(() => {
        const nextStep = totalGifts >= 2 ? REVEAL_STEPS.OPEN_2 : REVEAL_STEPS.SUSPENSE;
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: nextStep } : prev
        );
      }, 2350);
      return () => clearTimeout(t);
    }

    if (state.revealStep === REVEAL_STEPS.OPEN_2) {
      soundFX.giftPop();
      const t = setTimeout(() => {
        const nextStep = totalGifts >= 3 ? REVEAL_STEPS.OPEN_3 : REVEAL_STEPS.SUSPENSE;
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: nextStep } : prev
        );
      }, 2350);
      return () => clearTimeout(t);
    }

    if (state.revealStep === REVEAL_STEPS.OPEN_3) {
      soundFX.giftPop();
      const t = setTimeout(() => {
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: REVEAL_STEPS.SUSPENSE } : prev
        );
      }, 2700);
      return () => clearTimeout(t);
    }

    if (state.revealStep === REVEAL_STEPS.SUSPENSE) {
      const beatTimes = [350, 1000, 1600, 2150, 2650, 3100, 3450, 3750];
      const beats = beatTimes.map((ms) => setTimeout(() => soundFX.tick(), ms));
      const t = setTimeout(() => {
        soundFX.blackoutSuspense();
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: REVEAL_STEPS.BLACKOUT } : prev
        );
      }, 4100);
      return () => {
        beats.forEach(clearTimeout);
        clearTimeout(t);
      };
    }

    if (state.revealStep === REVEAL_STEPS.BLACKOUT) {
      const t = setTimeout(() => {
        const exploded = stateRef.current.lastRoundExploded;
        if (exploded) {
          soundFX.explosion();
        } else {
          soundFX.santaChime();
          confetti({ particleCount: 120, spread: 85, origin: { y: 0.55 } });
        }
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? { ...prev, revealStep: REVEAL_STEPS.FLASH } : prev
        );
      }, 1250);
      return () => clearTimeout(t);
    }

    if (state.revealStep === REVEAL_STEPS.FLASH) {
      const t = setTimeout(() => {
        updateState((prev) =>
          prev.phase === PHASES.REVEAL ? applyRevealScore(prev) : prev
        );
      }, 2800);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.revealStep, state.selectedSubmissionIds.length, updateState]);

  useEffect(() => {
    if (state.phase !== PHASES.GAME_OVER) return;
    if (state.winner === 'SANTA') {
      soundFX.victorySanta();
      confetti({ particleCount: 160, spread: 100, origin: { y: 0.55 } });
    } else {
      soundFX.victoryGrinch();
    }
  }, [state.phase, state.winner]);

  // Bots automáticos en todos los modos (Texto, Dibujo, Foto)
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
          const curMode = stateRef.current.mode;
          const text =
            curMode === GAME_MODES.TEXT
              ? BOT_ANSWERS[Math.floor(Math.random() * BOT_ANSWERS.length)]
              : '';
          const image =
            curMode !== GAME_MODES.TEXT ? generateBotArtwork(curMode, bot.name) : '';
          const hasCoal = bot.role === 'grinch' && Math.random() < 0.7;

          updateState((prev) => {
            if (prev.phase !== PHASES.WRITING) return prev;
            if (prev.submissions.some((s) => s.playerId === bot.id)) return prev;
            const nextSubs = [
              ...prev.submissions,
              {
                id: `sub-${bot.id}-${prev.round}`,
                playerId: bot.id,
                contentType: prev.mode,
                text,
                image,
                hasCoal,
              },
            ];
            const aliveCount = prev.players.filter((p) => p.alive).length;
            const nextState = { ...prev, submissions: nextSubs };
            return nextSubs.length >= aliveCount ? startShowcase(nextState) : nextState;
          });
        }, 1100 + idx * 550)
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
      }, 3000);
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
        }, 1600 + idx * 500)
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
    soundFX.join();
    updateState((prev) => ({
      ...prev,
      players: [
        ...prev.players,
        {
          id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: availableName,
          avatarId: '',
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
  const modeInfo = MODE_META[state.mode] || MODE_META.TEXT;

  const openedCount =
    state.revealStep === REVEAL_STEPS.OPEN_0
      ? 0
      : state.revealStep === REVEAL_STEPS.OPEN_1
      ? 1
      : state.revealStep === REVEAL_STEPS.OPEN_2
      ? 2
      : 3;

  const currentShowcaseSub = state.submissions[state.showcaseIndex] || null;
  const currentShowcaseAuthor = currentShowcaseSub
    ? state.players.find((p) => p.id === currentShowcaseSub.playerId)
    : null;

  return (
    <div
      className={`host-shell ${
        state.phase === PHASES.REVEAL &&
        state.revealStep === REVEAL_STEPS.RESULT &&
        state.lastRoundExploded
          ? 'bg-grinch-alert'
          : ''
      } ${state.phase === PHASES.MEETING ? 'bg-meeting-alert' : ''}`}
    >
      <div className="snow-layer" aria-hidden="true" />
      <HangingOrnaments />
      <WinterLandscape />

      {/* PANTALLA DE SUSPENSO PARPADEANDO ENTRE ROJO SANTA Y VERDE GRINCH */}
      {state.phase === PHASES.REVEAL && state.revealStep === REVEAL_STEPS.SUSPENSE && (
        <div className="fullscreen-verdict fullscreen-suspense">
          <div className="verdict-flash-inner">
            <div className="suspense-versus">
              <SantaCharacter size={160} />
              <span className="versus-badge">VS</span>
              <GrinchCharacter size={160} />
            </div>
            <h1>Revisando el trineo...</h1>
            <p>¿Se salva Santa o habrá carbón del Grinch?</p>
          </div>
        </div>
      )}

      {/* PANTALLA NEGRA DE SUSPENSO (1.2s) ANTES DE LA CORTINILLA */}
      {state.phase === PHASES.REVEAL && state.revealStep === REVEAL_STEPS.BLACKOUT && (
        <div className="fullscreen-verdict fullscreen-blackout">
          <div className="blackout-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
      )}

      {/* PANTALLA COMPLETA DE VEREDICTO CON CORTINILLA (VERDE GRINCH / ROJO SANTA) */}
      {state.phase === PHASES.REVEAL && state.revealStep === REVEAL_STEPS.FLASH && (
        <div
          className={`fullscreen-verdict ${
            state.lastRoundExploded ? 'verdict-flash-grinch' : 'verdict-flash-santa'
          }`}
        >
          <div className="verdict-curtain curtain-left" aria-hidden="true" />
          <div className="verdict-curtain curtain-right" aria-hidden="true" />
          <div className="verdict-flash-inner">
            <div className="verdict-char-stage">
              {state.lastRoundExploded ? (
                <GrinchCharacter size={220} />
              ) : (
                <SantaCharacter size={220} />
              )}
            </div>
            <h1>
              {state.lastRoundExploded ? '¡BOOOOM! ¡CARBÓN!' : '¡SE SALVÓ LA POSADA!'}
            </h1>
            <p>
              {state.lastRoundExploded
                ? 'El Grinch logró sabotear el trineo'
                : 'Los 3 regalos llegaron limpios para Santa'}
            </p>
          </div>
        </div>
      )}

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
              <SantaCharacter size={32} className="score-char" />
              <span>Santa</span>
              <div className="score-dots">
                {Array.from({ length: state.santaTarget }).map((_, i) => (
                  <span
                    key={i}
                    className={`score-pip ${i < state.santaScore ? 'filled-santa' : ''}`}
                  >
                    <Star
                      size={13}
                      strokeWidth={2.5}
                      fill={i < state.santaScore ? 'currentColor' : 'none'}
                    />
                  </span>
                ))}
              </div>
            </div>
            <div className="score-divider">
              Ronda {state.round || 1} · {modeInfo.label}
            </div>
            <div className="score-side grinch-side">
              <div className="score-dots">
                {Array.from({ length: state.grinchTarget }).map((_, i) => (
                  <span
                    key={i}
                    className={`score-pip ${i < state.grinchScore ? 'filled-grinch' : ''}`}
                  >
                    <Flame
                      size={13}
                      strokeWidth={2.5}
                      fill={i < state.grinchScore ? 'currentColor' : 'none'}
                    />
                  </span>
                ))}
              </div>
              <span>Grinch</span>
              <GrinchCharacter size={32} className="score-char" />
            </div>
          </div>
        )}

        <div className="topbar-right">
          <button
            className="btn-ghost btn-icon"
            onClick={() => setMuted(soundFX.toggleMute())}
            title={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? (
              <VolumeX size={20} strokeWidth={2.2} />
            ) : (
              <Volume2 size={20} strokeWidth={2.2} />
            )}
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
                  <span>Meta Santa / Grinch</span>
                  <select
                    value={state.settings.grinchTarget}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          grinchTarget: Number(e.target.value),
                        },
                      }))
                    }
                  >
                    <option value={2}>Santa 3 · Grinch 2 (Recomendado)</option>
                    <option value={3}>Santa 3 · Grinch 3 (Para 2 Grinches)</option>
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
                  <span>Tiempo por reto</span>
                  <select
                    value={state.settings.writingSeconds}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, writingSeconds: Number(e.target.value) },
                      }))
                    }
                  >
                    <option value={40}>40 segundos</option>
                    <option value={50}>50 segundos</option>
                    <option value={65}>65 segundos</option>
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
              Revisa tu celular en privado. Recuerda: en cada reto el{' '}
              <strong>Grinch solo recibe una pista</strong> y gana con{' '}
              <strong>{state.grinchTarget} explosiones</strong>.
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

        {/* ================= FASE 1: CREAR (SIN MOSTRAR LA FRASE EN TV) ================= */}
        {state.phase === PHASES.WRITING && (
          <div className="stage-column phase-enter" key={`writing-${state.round}`}>
            <div className="prompt-card snow-card">
              <div className="mode-badge-pill">
                <ModeIcon mode={state.mode} size={18} />
                Ronda {state.round} · {modeInfo.title}
              </div>
              <h1 className="prompt-text">¡Mira tu celular en secreto!</h1>
              <p className="muted-text">
                {modeInfo.tvHint} La consigna exacta solo aparece en el teléfono de los Duendes; el
                Grinch tiene una pista y deberá disimular.
              </p>
              <TimerBar
                timerEnd={state.timerEnd}
                totalSeconds={
                  state.mode === GAME_MODES.DRAW
                    ? Math.max(state.settings.writingSeconds, 60)
                    : state.settings.writingSeconds
                }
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

        {/* ================= FASE 1.5: SHOWCASE 1 POR 1 (50% FOTO / 50% RESPUESTA A TODO LO ANCHO) ================= */}
        {state.phase === PHASES.SHOWCASE && currentShowcaseSub && (
          <div className="stage-column stage-wide phase-enter" key={`showcase-${state.round}`}>
            <div className="reveal-header">
              <h2 className="prompt-mini">“{state.currentPrompt}”</h2>
            </div>

            <div className="showcase-split snow-card showcase-slide" key={currentShowcaseSub.id}>
              {/* MITAD IZQUIERDA (50%): FOTO DEL JUGADOR */}
              <div className="showcase-half showcase-left">
                {currentShowcaseAuthor?.avatarId &&
                (currentShowcaseAuthor.avatarId.startsWith('data:image/') ||
                  currentShowcaseAuthor.avatarId.startsWith('/')) ? (
                  <img
                    src={currentShowcaseAuthor.avatarId}
                    alt={currentShowcaseAuthor.name}
                    className="showcase-avatar-full"
                  />
                ) : (
                  <div className="showcase-avatar-fallback">
                    <Avatar
                      avatarId={currentShowcaseAuthor?.avatarId}
                      name={currentShowcaseAuthor?.name}
                      size="xl"
                    />
                  </div>
                )}
                <div className="showcase-name-ribbon">
                  <strong>{currentShowcaseAuthor?.name}</strong>
                  <span>
                    {state.showcaseIndex + 1} / {state.submissions.length}
                  </span>
                </div>
              </div>

              {/* MITAD DERECHA (50%): RESPUESTA / DIBUJO / FOTO EN GRANDE */}
              <div
                className={`showcase-half showcase-right ${
                  currentShowcaseSub.contentType !== GAME_MODES.TEXT ? 'showcase-right-media' : ''
                }`}
              >
                <span className="mode-badge-pill showcase-mode-float">
                  <ModeIcon mode={currentShowcaseSub.contentType} size={15} />
                  {MODE_META[currentShowcaseSub.contentType]?.title}
                </span>

                <div className="showcase-answer-wrap">
                  {currentShowcaseSub.contentType === GAME_MODES.TEXT ? (
                    <p className="showcase-quote">“{currentShowcaseSub.text}”</p>
                  ) : (
                    <img
                      src={currentShowcaseSub.image}
                      alt={`Creación de ${currentShowcaseAuthor?.name}`}
                      className={
                        currentShowcaseSub.contentType === GAME_MODES.PHOTO
                          ? 'showcase-photo-full'
                          : 'showcase-drawing-full'
                      }
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="showcase-controls showcase-controls-bar">
              <button
                className="btn-secondary"
                disabled={state.showcaseIndex === 0}
                onClick={() => {
                  soundFX.pop();
                  setState((prev) => ({
                    ...prev,
                    showcaseIndex: Math.max(0, prev.showcaseIndex - 1),
                  }));
                }}
              >
                <ChevronLeft size={19} strokeWidth={2.4} /> Anterior
              </button>

              {state.showcaseIndex < state.submissions.length - 1 ? (
                <button
                  className="btn-primary"
                  onClick={() => {
                    soundFX.pop();
                    setState((prev) => ({
                      ...prev,
                      showcaseIndex: Math.min(
                        prev.submissions.length - 1,
                        prev.showcaseIndex + 1
                      ),
                    }));
                  }}
                >
                  Siguiente <ChevronRight size={19} strokeWidth={2.4} />
                </button>
              ) : (
                <button
                  className="btn-primary"
                  onClick={() => {
                    soundFX.santaChime();
                    updateState((prev) => startSantaVote(prev));
                  }}
                >
                  Ver todas y votar por Santa <ArrowRight size={19} strokeWidth={2.4} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================= FASE 2: TODAS JUNTAS + VOTACIÓN SECRETA DE SANTA ================= */}
        {state.phase === PHASES.SANTA_VOTE && (
          <div className="stage-column phase-enter" key={`svote-${state.round}`}>
            <div className="vote-header-card snow-card">
              <div className="vote-header-top">
                <div>
                  <h2>¿Quién será el Santa de Turno?</h2>
                  <p className="muted-text">
                    Consigna: <strong>“{state.currentPrompt}”</strong> · ¡Ya pueden votar en secreto
                    en su celular!
                  </p>
                </div>
                <div className="vote-header-right">
                  <div className="vote-counter-box">
                    <Vote size={18} strokeWidth={2.3} />
                    <span>
                      <strong>{Object.keys(state.santaVotes || {}).length}</strong> /{' '}
                      <strong>{alivePlayers.length}</strong> votos
                    </span>
                  </div>
                  <button
                    className="btn-secondary btn-sm"
                    onClick={() => updateState((prev) => resolveSantaVote(prev))}
                  >
                    Cerrar votación
                  </button>
                </div>
              </div>
              <TimerBar
                timerEnd={state.timerEnd}
                totalSeconds={state.settings.santaVoteSeconds || 25}
                onTickLow={() => soundFX.tick()}
              />
            </div>

            <div className="gallery-grid">
              {state.submissions.map((sub) => {
                const author = state.players.find((p) => p.id === sub.playerId);
                return (
                  <div key={sub.id} className="gallery-card snow-card">
                    <div className="gallery-media-box">
                      {sub.contentType === GAME_MODES.TEXT ? (
                        <p className="gallery-quote">“{sub.text}”</p>
                      ) : (
                        <img src={sub.image} alt={author?.name} className="gallery-img" />
                      )}
                    </div>
                    <div className="gallery-author">
                      <Avatar avatarId={author?.avatarId} name={author?.name} size="sm" />
                      <strong>{author?.name}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= FASE 3: SANTA ELIGE 3 (SIN LÍMITE DE TIEMPO) ================= */}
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
              Está eligiendo <strong>3 regalos</strong> en su celular para subir al trineo (sin
              límite de tiempo).
            </p>
            <div className="tip-pill">
              <Bell size={16} strokeWidth={2.2} /> En cualquier momento puedes tocar{' '}
              <strong>Convocar Reunión</strong> en tu celular.
            </div>
          </div>
        )}

        {/* ================= FASE 4: REVELACIÓN 1 POR 1 + SUSPENSO + RESULTADO ================= */}
        {state.phase === PHASES.REVEAL && (
          <div className="stage-column phase-enter" key={`reveal-${state.round}`}>
            <div className="reveal-header">
              <h2 className="prompt-mini">
                Regalos elegidos por {santaPlayer?.name}: “{state.currentPrompt}”
              </h2>
            </div>

            <div className="gifts-trio">
              {chosenGifts.map((sub, idx) => {
                const author = state.players.find((p) => p.id === sub.playerId);
                const isOpen = idx < openedCount;
                const isJustOpening = idx === openedCount - 1;
                const isSuspense = state.revealStep === REVEAL_STEPS.SUSPENSE;
                const isResult = state.revealStep === REVEAL_STEPS.RESULT;

                return (
                  <div
                    key={sub.id}
                    className={`gift-stage-slot ${isOpen ? 'slot-open' : 'slot-closed'}`}
                  >
                    {/* Caja de regalo animada (tapa que vuela al abrirse) */}
                    {!isOpen ? (
                      <div className="gift-box-closed snow-card">
                        <div className="gift-lid">
                          <div className="gift-bow" />
                          <div className="gift-lid-ribbon" />
                        </div>
                        <div className="gift-base">
                          <div className="gift-base-ribbon" />
                          <span className="gift-box-label">Regalo #{idx + 1}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="gift-unbox-wrapper">
                        {isJustOpening && (
                          <div className="flying-lid" aria-hidden="true">
                            <div className="gift-bow" />
                            <div className="gift-lid-ribbon" />
                          </div>
                        )}
                        <div
                          className={`gift-card snow-card gift-pop-out ${
                            isSuspense ? 'card-scanning' : ''
                          } ${
                            isResult
                              ? state.lastRoundExploded
                                ? 'card-exploded'
                                : 'card-clean'
                              : ''
                          }`}
                        >
                          <div className="gift-num">
                            <Gift size={16} strokeWidth={2.4} /> Regalo {idx + 1}
                          </div>
                          {sub.contentType === GAME_MODES.TEXT ? (
                            <p className="gift-quote">“{sub.text}”</p>
                          ) : (
                            <img src={sub.image} alt={author?.name} className="gift-media" />
                          )}
                          <div className="gift-author">
                            <Avatar avatarId={author?.avatarId} name={author?.name} size="sm" />
                            <span>{author?.name}</span>
                          </div>
                        </div>
                        <div className="opened-box-rim" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {(state.revealStep === REVEAL_STEPS.OPEN_0 ||
              state.revealStep === REVEAL_STEPS.OPEN_1 ||
              state.revealStep === REVEAL_STEPS.OPEN_2 ||
              state.revealStep === REVEAL_STEPS.OPEN_3) && (
              <div className="reveal-banner banner-neutral">
                <Gift size={20} strokeWidth={2.3} /> Abriendo regalos uno por uno...
              </div>
            )}

            {state.revealStep === REVEAL_STEPS.SUSPENSE && (
              <div className="reveal-banner banner-scanning">
                <Search size={20} strokeWidth={2.4} /> Escaneando el trineo... ¿habrá carbón?
              </div>
            )}

            {state.revealStep === REVEAL_STEPS.RESULT && (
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
                        ...new Set([
                          ...chosenGifts.map(
                            (g) => state.players.find((p) => p.id === g.playerId)?.name
                          ),
                          `${santaPlayer?.name} (Santa)`,
                        ]),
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
                    {state.santaScore >= state.santaTarget ||
                    state.grinchScore >= state.grinchTarget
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
                    {voted ? (
                      <Check size={16} strokeWidth={2.8} />
                    ) : (
                      <Clock size={15} strokeWidth={2.2} />
                    )}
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
              <div className="winner-char-wrap">
                {state.winner === 'SANTA' ? (
                  <SantaCharacter size={165} />
                ) : (
                  <GrinchCharacter size={165} />
                )}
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
                            Ronda {h.round} ({MODE_META[h.mode]?.label || 'Texto'}) · Santa: {sName}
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
                                <strong>{aName}:</strong>{' '}
                                {c.contentType === GAME_MODES.TEXT
                                  ? `“${c.text}”`
                                  : `[${MODE_META[c.contentType]?.label}]`}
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
