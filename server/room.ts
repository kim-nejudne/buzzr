import type { QuestionSet, Room, RoomSettings } from '../shared/types.js';

export interface NewRoom {
  code: string;
  hostTokenHash: string;
  /** Null for Free play, which has no question set (F185). */
  set: QuestionSet | null;
  settings: RoomSettings;
  /** Wall-clock ms (`Date.now`), so the sweeper can compare `lastActivityAt`. */
  now: number;
}

/**
 * What a Free play room holds in place of a question set (F185): the title the devices show, and no
 * questions. Made here only: `questionSetSchema` refuses a set with none.
 */
export function freePlaySet(now: number): QuestionSet {
  return {
    id: 'free-play',
    title: 'Free play',
    questions: [],
    createdAt: now,
    updatedAt: now,
    schemaVersion: 1,
  };
}

/** A fresh room in LOBBY with no players. Pure: the code and token hash come from the caller. */
export function createRoom({ code, hostTokenHash, set, settings, now }: NewRoom): Room {
  return {
    code,
    hostTokenHash,
    set: set ?? freePlaySet(now),
    freePlay: set === null,
    settings: { ...settings },
    players: {},
    kickedIds: [],
    phase: 'LOBBY',
    questionIndex: -1,
    openingCounter: 0,
    buzzes: [],
    windowStartedAt: null,
    openedAt: null,
    falseStarts: [],
    winnerId: null,
    lockedOut: [],
    judgements: [],
    reopenAt: null,
    undo: [],
    answerTimer: null,
    buzzTimer: null,
    answers: {},
    answeringTimer: null,
    typed: null,
    autoOpenAt: null,
    hostDevices: 0,
    session: { gameNumber: 1, totals: {}, players: {}, carried: {} },
    usedQuestionIds: [],
    showScoreboard: false,
    createdAt: now,
    lastActivityAt: now,
  };
}
