import {
  GAME_MODES,
  MODE_ORDER,
  TEXT_PROMPTS,
  DRAW_PROMPTS,
  PHOTO_PROMPTS,
  BOT_ANSWERS,
  generateBotArtwork,
  shuffle,
} from '../data/gameData';

export const PHASES = {
  LOBBY: 'LOBBY',
  ROLE_REVEAL: 'ROLE_REVEAL',
  WRITING: 'WRITING',
  SHOWCASE: 'SHOWCASE',
  SANTA_VOTE: 'SANTA_VOTE',
  SANTA_PICKING: 'SANTA_PICKING',
  REVEAL: 'REVEAL',
  MEETING: 'MEETING',
  MEETING_RESULT: 'MEETING_RESULT',
  GAME_OVER: 'GAME_OVER',
};

export const REVEAL_STEPS = {
  OPEN_0: 'OPEN_0',
  OPEN_1: 'OPEN_1',
  OPEN_2: 'OPEN_2',
  OPEN_3: 'OPEN_3',
  SUSPENSE: 'SUSPENSE',
  BLACKOUT: 'BLACKOUT',
  FLASH: 'FLASH',
  RESULT: 'RESULT',
};

export function createInitialState(roomCode) {
  return {
    roomCode,
    phase: PHASES.LOBBY,
    round: 0,
    mode: GAME_MODES.TEXT,
    santaScore: 0,
    grinchScore: 0,
    santaTarget: 3,
    grinchTarget: 2,
    settings: {
      grinchCount: 'auto', // 'auto' | 1 | 2
      writingSeconds: 50,
      santaVoteSeconds: 25,
      meetingSeconds: 60,
      santaTarget: 3,
      grinchTarget: 2,
    },
    players: [],
    usedPrompts: [],
    currentPrompt: '',
    grinchHint: '',
    santaHistory: [],
    santaVotes: {},
    santaId: null,
    submissions: [], // { id, playerId, contentType, text, image, hasCoal }
    showcaseIndex: 0,
    selectedSubmissionIds: [],
    santaAddedCoal: false,
    revealStep: REVEAL_STEPS.OPEN_0,
    lastRoundExploded: false,
    scoreApplied: false,
    history: [],
    meeting: null,
    winner: null,
    winReason: '',
    timerEnd: null,
  };
}

export function getGrinchCount(playerCount, setting) {
  if (setting === 1) return 1;
  if (setting === 2) return playerCount >= 6 ? 2 : 1;
  return playerCount >= 9 ? 2 : 1;
}

export function assignRoles(state, forcedGrinchIds = []) {
  const count = getGrinchCount(state.players.length, state.settings.grinchCount);
  const validForced = forcedGrinchIds.filter((id) =>
    state.players.some((p) => p.id === id)
  );
  const grinchSet = new Set(validForced);

  if (grinchSet.size < count) {
    const remaining = shuffle(
      state.players.map((p) => p.id).filter((id) => !grinchSet.has(id))
    );
    remaining.slice(0, count - grinchSet.size).forEach((id) => grinchSet.add(id));
  }

  return {
    ...state,
    phase: PHASES.ROLE_REVEAL,
    round: 0,
    santaScore: 0,
    grinchScore: 0,
    santaTarget: state.settings.santaTarget,
    grinchTarget: state.settings.grinchTarget,
    usedPrompts: [],
    santaHistory: [],
    history: [],
    winner: null,
    winReason: '',
    meeting: null,
    players: state.players.map((p) => ({
      ...p,
      role: grinchSet.has(p.id) ? 'grinch' : 'elf',
      alive: true,
      usedMeeting: false,
    })),
    timerEnd: Date.now() + 9000,
  };
}

function pickPromptForMode(mode, usedPrompts, players) {
  const bank =
    mode === GAME_MODES.DRAW
      ? DRAW_PROMPTS
      : mode === GAME_MODES.PHOTO
      ? PHOTO_PROMPTS
      : TEXT_PROMPTS;

  let available = bank.filter((item) => !usedPrompts.includes(item.prompt));
  if (available.length === 0) available = [...bank];
  const chosen = available[Math.floor(Math.random() * available.length)];

  let finalPrompt = chosen.prompt;
  if (mode === GAME_MODES.PHOTO && finalPrompt.includes('{PLAYER}')) {
    const alive = players.filter((p) => p.alive);
    const randomPlayer =
      alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)].name : 'tu amigo';
    finalPrompt = finalPrompt.replace(/\{PLAYER\}/g, randomPlayer);
  }

  return {
    rawKey: chosen.prompt,
    prompt: finalPrompt,
    hint: chosen.hint,
  };
}

export function startWritingRound(state) {
  const nextRound = state.round + 1;
  const mode = MODE_ORDER[(nextRound - 1) % MODE_ORDER.length];
  const picked = pickPromptForMode(mode, state.usedPrompts, state.players);

  // Dar un poco más de tiempo para dibujo o foto si el ajuste es muy corto
  const baseSecs = state.settings.writingSeconds || 50;
  const durationSecs = mode === GAME_MODES.DRAW ? Math.max(baseSecs, 60) : baseSecs;

  return {
    ...state,
    phase: PHASES.WRITING,
    round: nextRound,
    mode,
    currentPrompt: picked.prompt,
    grinchHint: picked.hint,
    usedPrompts: [...state.usedPrompts, picked.rawKey],
    santaId: null,
    santaVotes: {},
    submissions: [],
    showcaseIndex: 0,
    selectedSubmissionIds: [],
    santaAddedCoal: false,
    revealStep: REVEAL_STEPS.OPEN_0,
    lastRoundExploded: false,
    scoreApplied: false,
    timerEnd: Date.now() + durationSecs * 1000,
  };
}

export function startShowcase(state) {
  const alivePlayers = state.players.filter((p) => p.alive);
  const existingPlayerIds = new Set(state.submissions.map((s) => s.playerId));
  const fullSubmissions = [...state.submissions];

  // Si alguien no alcanzó a enviar, crear una respuesta automática según el modo
  alivePlayers.forEach((p) => {
    if (!existingPlayerIds.has(p.id)) {
      if (state.mode === GAME_MODES.TEXT) {
        const randomAns = BOT_ANSWERS[Math.floor(Math.random() * BOT_ANSWERS.length)];
        fullSubmissions.push({
          id: `sub-${p.id}-${state.round}`,
          playerId: p.id,
          contentType: GAME_MODES.TEXT,
          text: randomAns,
          image: '',
          hasCoal: false,
        });
      } else {
        fullSubmissions.push({
          id: `sub-${p.id}-${state.round}`,
          playerId: p.id,
          contentType: state.mode,
          text: '',
          image: generateBotArtwork(state.mode, p.name),
          hasCoal: false,
        });
      }
    }
  });

  return {
    ...state,
    phase: PHASES.SHOWCASE,
    submissions: shuffle(fullSubmissions),
    showcaseIndex: 0,
    timerEnd: null,
  };
}

export function startSantaVote(state) {
  return {
    ...state,
    phase: PHASES.SANTA_VOTE,
    santaVotes: {},
    santaId: null,
    timerEnd: Date.now() + (state.settings.santaVoteSeconds || 25) * 1000,
  };
}

export function resolveSantaVote(state) {
  const alivePlayers = state.players.filter((p) => p.alive);
  if (alivePlayers.length === 0) return state;

  const tally = {};
  Object.values(state.santaVotes || {}).forEach((targetId) => {
    if (alivePlayers.some((p) => p.id === targetId)) {
      tally[targetId] = (tally[targetId] || 0) + 1;
    }
  });

  let maxVotes = 0;
  let leaders = [];
  Object.entries(tally).forEach(([targetId, count]) => {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [targetId];
    } else if (count === maxVotes) {
      leaders.push(targetId);
    }
  });

  const pool = leaders.length > 0 ? leaders : alivePlayers.map((p) => p.id);
  const chosenId = pool[Math.floor(Math.random() * pool.length)];

  return startSantaPicking(state, chosenId);
}

export function startSantaPicking(state, forcedSantaId = null) {
  const alive = state.players.filter((p) => p.alive);
  const chosenId = forcedSantaId || alive[0]?.id || null;
  return {
    ...state,
    phase: PHASES.SANTA_PICKING,
    santaId: chosenId,
    santaHistory: chosenId ? [...state.santaHistory, chosenId] : state.santaHistory,
    selectedSubmissionIds: [],
    santaAddedCoal: false,
    timerEnd: null, // Sin límite de tiempo para Santa de Turno
  };
}

// Ahora incluye TODAS las respuestas (incluso la del propio Santa de Turno)
export function getSantaCandidates(state) {
  return state.submissions;
}

export function finalizeSantaPick(state, selectedIds, santaAddedCoal = false) {
  const candidates = getSantaCandidates(state);
  const validIds = selectedIds.filter((id) => candidates.some((c) => c.id === id));

  while (validIds.length < Math.min(3, candidates.length)) {
    const remaining = candidates.find((c) => !validIds.includes(c.id));
    if (!remaining) break;
    validIds.push(remaining.id);
  }

  const chosenSubs = validIds
    .map((id) => state.submissions.find((s) => s.id === id))
    .filter(Boolean);

  const santaPlayer = state.players.find((p) => p.id === state.santaId);
  const actualSantaCoal = santaPlayer?.role === 'grinch' ? Boolean(santaAddedCoal) : false;
  const giftCoalAuthors = chosenSubs.filter((s) => s.hasCoal).map((s) => s.playerId);
  const exploded = actualSantaCoal || giftCoalAuthors.length > 0;

  const roundLog = {
    round: state.round,
    mode: state.mode,
    prompt: state.currentPrompt,
    santaId: state.santaId,
    santaAddedCoal: actualSantaCoal,
    chosen: chosenSubs.map((s) => ({
      playerId: s.playerId,
      contentType: s.contentType,
      text: s.text,
      image: s.image,
      hasCoal: s.hasCoal,
    })),
    exploded,
  };

  // IMPORTANTE: NO sumamos el punto todavía para no spoilear el marcador antes del suspenso
  return {
    ...state,
    phase: PHASES.REVEAL,
    selectedSubmissionIds: validIds,
    santaAddedCoal: actualSantaCoal,
    revealStep: REVEAL_STEPS.OPEN_0,
    lastRoundExploded: exploded,
    scoreApplied: false,
    history: [...state.history, roundLog],
    timerEnd: null,
  };
}

// Aplica el punto en el marcador justo al terminar la pantalla verde/roja
export function applyRevealScore(state) {
  if (state.scoreApplied) {
    return { ...state, revealStep: REVEAL_STEPS.RESULT };
  }
  return {
    ...state,
    revealStep: REVEAL_STEPS.RESULT,
    scoreApplied: true,
    santaScore: state.lastRoundExploded ? state.santaScore : state.santaScore + 1,
    grinchScore: state.lastRoundExploded ? state.grinchScore + 1 : state.grinchScore,
  };
}

export function checkScoreWinner(state) {
  if (state.santaScore >= state.santaTarget) {
    return {
      ...state,
      phase: PHASES.GAME_OVER,
      winner: 'SANTA',
      winReason: `¡Santa completó ${state.santaTarget} envíos limpios y salvó la posada!`,
      timerEnd: null,
    };
  }
  if (state.grinchScore >= state.grinchTarget) {
    return {
      ...state,
      phase: PHASES.GAME_OVER,
      winner: 'GRINCH',
      winReason: `¡El Grinch logró ${state.grinchTarget} explosiones y se robó la Navidad!`,
      timerEnd: null,
    };
  }
  return state;
}

export function startMeeting(state, callerId) {
  const caller = state.players.find((p) => p.id === callerId);
  if (!caller || !caller.alive || caller.usedMeeting) return state;
  if (
    state.phase === PHASES.LOBBY ||
    state.phase === PHASES.ROLE_REVEAL ||
    state.phase === PHASES.MEETING ||
    state.phase === PHASES.MEETING_RESULT ||
    state.phase === PHASES.GAME_OVER
  ) {
    return state;
  }

  return {
    ...state,
    phase: PHASES.MEETING,
    players: state.players.map((p) =>
      p.id === callerId ? { ...p, usedMeeting: true } : p
    ),
    meeting: {
      callerId,
      callerName: caller.name,
      votes: {},
      resumePhase: state.phase,
      result: null,
    },
    timerEnd: Date.now() + state.settings.meetingSeconds * 1000,
  };
}

export function resolveMeetingVotes(state) {
  if (!state.meeting) return state;
  const tally = {};
  Object.values(state.meeting.votes).forEach((targetId) => {
    tally[targetId] = (tally[targetId] || 0) + 1;
  });

  let maxVotes = 0;
  let leaders = [];
  Object.entries(tally).forEach(([target, count]) => {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [target];
    } else if (count === maxVotes) {
      leaders.push(target);
    }
  });

  let expelledId = null;
  let skipped = false;
  if (maxVotes === 0 || leaders.length > 1 || leaders[0] === 'SKIP') {
    skipped = true;
  } else {
    expelledId = leaders[0];
  }

  const updatedPlayers = expelledId
    ? state.players.map((p) => (p.id === expelledId ? { ...p, alive: false } : p))
    : state.players;

  const expelledPlayer = expelledId
    ? state.players.find((p) => p.id === expelledId)
    : null;

  return {
    ...state,
    phase: PHASES.MEETING_RESULT,
    players: updatedPlayers,
    meeting: {
      ...state.meeting,
      result: {
        expelledId,
        expelledName: expelledPlayer?.name || null,
        expelledRole: expelledPlayer?.role || null,
        skipped,
        tally,
      },
    },
    timerEnd: null,
  };
}

export function continueAfterMeeting(state) {
  const alivePlayers = state.players.filter((p) => p.alive);
  const aliveGrinches = alivePlayers.filter((p) => p.role === 'grinch');
  const aliveElves = alivePlayers.filter((p) => p.role === 'elf');

  if (aliveGrinches.length === 0) {
    return {
      ...state,
      phase: PHASES.GAME_OVER,
      winner: 'SANTA',
      winReason: '¡Los Duendes descubrieron y expulsaron al Grinch en la reunión!',
      meeting: null,
    };
  }

  if (aliveGrinches.length >= aliveElves.length || alivePlayers.length <= 2) {
    return {
      ...state,
      phase: PHASES.GAME_OVER,
      winner: 'GRINCH',
      winReason: '¡Quedaron muy pocos Duendes! El Grinch tomó el control del Taller.',
      meeting: null,
    };
  }

  const scoreChecked = checkScoreWinner(state);
  if (scoreChecked.phase === PHASES.GAME_OVER) {
    return { ...scoreChecked, meeting: null };
  }

  const prev = state.meeting?.resumePhase;
  const cleanState = { ...state, meeting: null };

  if (prev === PHASES.REVEAL) {
    return startWritingRound(cleanState);
  }
  if (prev === PHASES.SHOWCASE) {
    return { ...cleanState, phase: PHASES.SHOWCASE, timerEnd: null };
  }
  if (prev === PHASES.SANTA_VOTE) {
    return startSantaVote(cleanState);
  }
  if (prev === PHASES.SANTA_PICKING) {
    const santaStillAlive = cleanState.players.find((p) => p.id === cleanState.santaId)?.alive;
    if (!santaStillAlive) {
      return startSantaVote(cleanState);
    }
    return {
      ...cleanState,
      phase: PHASES.SANTA_PICKING,
      timerEnd: null,
    };
  }
  return {
    ...cleanState,
    phase: PHASES.WRITING,
    timerEnd: Date.now() + cleanState.settings.writingSeconds * 1000,
  };
}

// ============================================================================
// ESTADO SANITIZADO PARA CADA CELULAR (El Grinch solo recibe pista en WRITING)
// ============================================================================
export function buildPlayerView(state, playerId) {
  const me = state.players.find((p) => p.id === playerId);
  if (!me) return null;

  const isGrinch = me.role === 'grinch';
  const fellowGrinches = isGrinch
    ? state.players
        .filter((p) => p.role === 'grinch' && p.id !== playerId)
        .map((p) => ({ id: p.id, name: p.name, avatarId: p.avatarId }))
    : [];

  const isSanta = state.santaId === playerId;
  const santaPlayer = state.players.find((p) => p.id === state.santaId);
  const mySubmission = state.submissions.find((s) => s.playerId === playerId);

  // En WRITING, el Grinch solo recibe la pista; los Duendes reciben la frase exacta
  const promptForMe =
    state.phase === PHASES.WRITING && isGrinch ? state.grinchHint : state.currentPrompt;

  const santaOptions =
    state.phase === PHASES.SANTA_PICKING && isSanta
      ? getSantaCandidates(state).map((s) => {
          const author = state.players.find((p) => p.id === s.playerId);
          return {
            id: s.id,
            contentType: s.contentType,
            text: s.text,
            image: s.image,
            authorName: author?.name || 'Jugador',
            isMine: s.playerId === playerId,
          };
        })
      : [];

  const canCallMeeting =
    me.alive &&
    !me.usedMeeting &&
    (state.phase === PHASES.WRITING ||
      state.phase === PHASES.SHOWCASE ||
      state.phase === PHASES.SANTA_VOTE ||
      state.phase === PHASES.SANTA_PICKING ||
      (state.phase === PHASES.REVEAL && state.revealStep === REVEAL_STEPS.RESULT));

  return {
    roomCode: state.roomCode,
    phase: state.phase,
    round: state.round,
    mode: state.mode,
    santaScore: state.santaScore,
    grinchScore: state.grinchScore,
    santaTarget: state.santaTarget,
    grinchTarget: state.grinchTarget,
    promptForMe,
    isHintOnly: state.phase === PHASES.WRITING && isGrinch,
    timerEnd: state.timerEnd,
    revealStep: state.revealStep,
    lastRoundExploded:
      state.revealStep === REVEAL_STEPS.FLASH || state.revealStep === REVEAL_STEPS.RESULT
        ? state.lastRoundExploded
        : false,
    winner: state.winner,
    winReason: state.winReason,
    me: {
      id: me.id,
      name: me.name,
      avatarId: me.avatarId,
      role: me.role,
      alive: me.alive,
      usedMeeting: me.usedMeeting,
    },
    fellowGrinches,
    isSanta,
    santaName: santaPlayer?.name || '',
    hasSubmitted: Boolean(mySubmission),
    hasVotedSanta: Boolean(state.santaVotes?.[playerId]),
    santaOptions,
    canCallMeeting,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      alive: p.alive,
      role: state.phase === PHASES.GAME_OVER || !p.alive ? p.role : null,
    })),
    meeting: state.meeting
      ? {
          callerId: state.meeting.callerId,
          callerName: state.meeting.callerName,
          hasVoted: Boolean(state.meeting.votes[playerId]),
          myVote: state.meeting.votes[playerId] || null,
          result: state.meeting.result,
        }
      : null,
  };
}
