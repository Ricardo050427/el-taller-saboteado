import { PROMPTS, BOT_ANSWERS, shuffle } from '../data/gameData';

export const PHASES = {
  LOBBY: 'LOBBY',
  ROLE_REVEAL: 'ROLE_REVEAL',
  WRITING: 'WRITING',
  SANTA_VOTE: 'SANTA_VOTE',
  SANTA_PICKING: 'SANTA_PICKING',
  REVEAL: 'REVEAL',
  MEETING: 'MEETING',
  MEETING_RESULT: 'MEETING_RESULT',
  GAME_OVER: 'GAME_OVER',
};

export function createInitialState(roomCode) {
  return {
    roomCode,
    phase: PHASES.LOBBY,
    round: 0,
    santaScore: 0,
    grinchScore: 0,
    targetScore: 3,
    settings: {
      grinchCount: 'auto', // 'auto' | 1 | 2
      writingSeconds: 45,
      santaVoteSeconds: 25,
      meetingSeconds: 60,
      targetScore: 3,
    },
    players: [], // { id, name, avatarId, role: 'elf'|'grinch'|null, alive: true, isBot: false, connected: true, usedMeeting: false }
    usedPrompts: [],
    currentPrompt: '',
    santaHistory: [], // playerIds who already were Santa de Turno
    santaVotes: {}, // { [voterId]: targetPlayerId }
    santaId: null,
    submissions: [], // { id, playerId, text, hasCoal }
    selectedSubmissionIds: [], // 3 ids chosen by Santa
    santaAddedCoal: false,
    revealStep: 'SHOW_GIFTS', // 'SHOW_GIFTS' | 'SCANNING' | 'RESULT'
    lastRoundExploded: false,
    history: [], // full log for end-of-game sabotage replay
    meeting: null, // { callerId, callerName, votes: { [voterId]: targetId | 'SKIP' }, resumePhase, result: { expelledId, skipped, tally } }
    winner: null, // 'SANTA' | 'GRINCH'
    winReason: '',
    timerEnd: null, // timestamp ms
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
    targetScore: state.settings.targetScore,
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

export function startWritingRound(state) {
  let available = PROMPTS.filter((p) => !state.usedPrompts.includes(p));
  if (available.length === 0) available = [...PROMPTS];
  const prompt = available[Math.floor(Math.random() * available.length)];

  return {
    ...state,
    phase: PHASES.WRITING,
    round: state.round + 1,
    currentPrompt: prompt,
    usedPrompts: [...state.usedPrompts, prompt],
    santaId: null,
    santaVotes: {},
    submissions: [],
    selectedSubmissionIds: [],
    santaAddedCoal: false,
    revealStep: 'SHOW_GIFTS',
    lastRoundExploded: false,
    timerEnd: Date.now() + state.settings.writingSeconds * 1000,
  };
}

export function pickNextSanta(state) {
  const alivePlayers = state.players.filter((p) => p.alive);
  if (alivePlayers.length === 0) return null;

  // Preferir jugadores vivos que aún no han sido Santa
  let candidates = alivePlayers.filter((p) => !state.santaHistory.includes(p.id));
  let nextHistory = [...state.santaHistory];
  if (candidates.length === 0) {
    candidates = alivePlayers;
    nextHistory = [];
  }
  // Preferir humanos primero si hay bots para mejor experiencia
  const humanCandidates = candidates.filter((p) => !p.isBot);
  const pool = humanCandidates.length > 0 ? humanCandidates : candidates;
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  return {
    santaId: chosen.id,
    santaHistory: [...nextHistory, chosen.id],
  };
}

export function startSantaVote(state) {
  // Asegurar que todos los jugadores vivos tengan una respuesta (si alguien no alcanzó, poner una automática)
  const alivePlayers = state.players.filter((p) => p.alive);
  const existingPlayerIds = new Set(state.submissions.map((s) => s.playerId));
  const fallbackSubmissions = [...state.submissions];

  alivePlayers.forEach((p) => {
    if (!existingPlayerIds.has(p.id)) {
      const randomAns = BOT_ANSWERS[Math.floor(Math.random() * BOT_ANSWERS.length)];
      fallbackSubmissions.push({
        id: `sub-${p.id}-${state.round}`,
        playerId: p.id,
        text: randomAns,
        hasCoal: false,
      });
    }
  });

  return {
    ...state,
    phase: PHASES.SANTA_VOTE,
    submissions: shuffle(fallbackSubmissions),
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
  const chosenId = forcedSantaId || pickNextSanta(state)?.santaId || null;
  return {
    ...state,
    phase: PHASES.SANTA_PICKING,
    santaId: chosenId,
    santaHistory: chosenId ? [...state.santaHistory, chosenId] : state.santaHistory,
    selectedSubmissionIds: [],
    santaAddedCoal: false,
    // El Santa de Turno NO tiene límite de tiempo para elegir
    timerEnd: null,
  };
}

export function getSantaCandidates(state) {
  const nonSanta = state.submissions.filter((s) => s.playerId !== state.santaId);
  // Si hay al menos 3 respuestas de otros jugadores, excluimos la del propio Santa
  return nonSanta.length >= 3 ? nonSanta : state.submissions;
}

export function finalizeSantaPick(state, selectedIds, santaAddedCoal = false) {
  const candidates = getSantaCandidates(state);
  const validIds = selectedIds.filter((id) => candidates.some((c) => c.id === id));

  // Completar hasta 3 si faltó elegir alguno por tiempo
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

  const nextSantaScore = exploded ? state.santaScore : state.santaScore + 1;
  const nextGrinchScore = exploded ? state.grinchScore + 1 : state.grinchScore;

  const roundLog = {
    round: state.round,
    prompt: state.currentPrompt,
    santaId: state.santaId,
    santaAddedCoal: actualSantaCoal,
    chosen: chosenSubs.map((s) => ({
      playerId: s.playerId,
      text: s.text,
      hasCoal: s.hasCoal,
    })),
    exploded,
  };

  return {
    ...state,
    phase: PHASES.REVEAL,
    selectedSubmissionIds: validIds,
    santaAddedCoal: actualSantaCoal,
    revealStep: 'SHOW_GIFTS',
    lastRoundExploded: exploded,
    santaScore: nextSantaScore,
    grinchScore: nextGrinchScore,
    history: [...state.history, roundLog],
    timerEnd: null,
  };
}

export function checkScoreWinner(state) {
  if (state.santaScore >= state.targetScore) {
    return {
      ...state,
      phase: PHASES.GAME_OVER,
      winner: 'SANTA',
      winReason: `¡Santa completó ${state.targetScore} envíos limpios y salvó la posada!`,
      timerEnd: null,
    };
  }
  if (state.grinchScore >= state.targetScore) {
    return {
      ...state,
      phase: PHASES.GAME_OVER,
      winner: 'GRINCH',
      winReason: `¡El Grinch saboteó ${state.targetScore} envíos y se robó la Navidad!`,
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

  // Encontrar el máximo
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

  // Verificar si ya se había llegado a la meta de puntos antes de la reunión
  const scoreChecked = checkScoreWinner(state);
  if (scoreChecked.phase === PHASES.GAME_OVER) {
    return { ...scoreChecked, meeting: null };
  }

  const prev = state.meeting?.resumePhase;
  const cleanState = { ...state, meeting: null };

  // Si la reunión interrumpió mientras Santa elegía o tras el resultado, iniciamos ronda nueva si Santa fue expulsado o si ya había terminado
  if (prev === PHASES.REVEAL) {
    return startWritingRound(cleanState);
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
  // Si fue durante WRITING, reanudar WRITING con tiempo fresco
  return {
    ...cleanState,
    phase: PHASES.WRITING,
    timerEnd: Date.now() + cleanState.settings.writingSeconds * 1000,
  };
}

// ============================================================================
// ESTADO SANITIZADO PARA CADA CELULAR (Cero fugas de información secreta)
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

  // Solo Santa de Turno recibe las respuestas anónimas para elegir
  const santaOptions =
    state.phase === PHASES.SANTA_PICKING && isSanta
      ? getSantaCandidates(state).map((s) => ({
          id: s.id,
          text: s.text,
        }))
      : [];

  const canCallMeeting =
    me.alive &&
    !me.usedMeeting &&
    (state.phase === PHASES.WRITING ||
      state.phase === PHASES.SANTA_VOTE ||
      state.phase === PHASES.SANTA_PICKING ||
      (state.phase === PHASES.REVEAL && state.revealStep === 'RESULT'));

  return {
    roomCode: state.roomCode,
    phase: state.phase,
    round: state.round,
    santaScore: state.santaScore,
    grinchScore: state.grinchScore,
    targetScore: state.targetScore,
    currentPrompt: state.currentPrompt,
    timerEnd: state.timerEnd,
    revealStep: state.revealStep,
    lastRoundExploded: state.lastRoundExploded,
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
      // Solo revelar roles cuando el juego terminó o el jugador fue expulsado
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
