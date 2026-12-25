import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, REOPEN_DELAY_MS } from '../shared/constants.js';
import type { Room, RoomSettings } from '../shared/types.js';
import {
  canUndo,
  FREE_PLAY_ERROR,
  reduce,
  WRONG_PHASE_ERROR,
  type Action,
  type Effect,
  type ReduceResult,
  type TimerAction,
} from './reducer.js';
import { createRoom } from './room.js';
import { T0, makePlayer, makeSet, withPlayers } from './test/rooms.js';

const NOW = T0 + 10_000;

function ok(result: ReduceResult): Extract<ReduceResult, { ok: true }> {
  if (!result.ok) throw new Error(`Expected ok, got error: ${result.error}`);
  return result;
}

function step(room: Room, action: Action, now = NOW, mono?: number): Room {
  return ok(reduce(room, action, now, mono)).room;
}

function play(room: Room, ...actions: Action[]): Room {
  return actions.reduce((r, action) => step(r, action), room);
}

function error(room: Room, action: Action): string {
  const result = reduce(room, action, NOW);
  if (result.ok) throw new Error('Expected an error, got ok');
  return result.error;
}

const start: Action = { type: 'host:start' };
const open: Action = { type: 'host:open' };
const clear: Action = { type: 'host:reveal' };
const undo: Action = { type: 'host:undo' };
const correct: Action = { type: 'host:judge', result: 'correct' };
const wrong: Action = { type: 'host:judge', result: 'wrong' };
const press = (playerId: string, receivedAt = 500): Action => ({
  type: 'player:buzz',
  playerId,
  receivedAt,
});

/** The one timer of `type` among `effects`, as the gateway would dispatch it. */
function scheduled(effects: Effect[], type: TimerAction['type']): TimerAction {
  const found = effects.flatMap((e) =>
    e.type === 'schedule' && e.action.type === type ? [e.action] : [],
  );
  expect(found).toHaveLength(1);
  return found[0]!;
}

function schedules(effects: Effect[]): string[] {
  return effects.flatMap((e) => (e.type === 'schedule' ? [e.action.type] : []));
}

/** A Free play lobby with three connected players. */
function lobby(settings: Partial<RoomSettings> = {}): Room {
  return withPlayers(
    createRoom({
      code: 'ABCD',
      hostTokenHash: 'hash',
      set: null,
      settings: { ...DEFAULT_SETTINGS, ...settings },
      now: T0,
    }),
    ['p1', 'p2', 'p3'].map((id) => makePlayer(id)),
  );
}

/** Round 1, with its buzzers open. Auto-open may already have opened them. */
function opened(settings: Partial<RoomSettings> = {}): Room {
  const room = step(lobby(settings), start);
  return room.phase === 'OPEN' ? room : step(room, open);
}

/** `room` once `playerId` has buzzed and the collection window has closed. */
function buzz(room: Room, playerId = 'p1'): Room {
  const pressed = ok(reduce(room, press(playerId), NOW));
  return step(pressed.room, scheduled(pressed.effects, 'windowClosed'));
}

const buzzed = (settings: Partial<RoomSettings> = {}) => buzz(opened(settings));
const scores = (room: Room) => Object.values(room.players).map((p) => p.score);

describe('a Free play room', () => {
  it('holds an empty set titled "Free play"', () => {
    expect(lobby()).toMatchObject({ freePlay: true, phase: 'LOBBY', questionIndex: -1 });
    expect(lobby().set).toMatchObject({ title: 'Free play', questions: [] });
  });

  it('a room made with a set is not Free play', () => {
    const set = makeSet();
    const room = createRoom({
      code: 'ABCD',
      hostTokenHash: 'hash',
      set,
      settings: DEFAULT_SETTINGS,
      now: T0,
    });
    expect(room).toMatchObject({ freePlay: false, set });
  });

  it('stops being Free play when a new game brings a set', () => {
    const room = play(buzzed(), correct, { type: 'host:end' });
    const next = step(room, { type: 'host:newGame', set: makeSet(), keepScores: false });
    expect(next).toMatchObject({ freePlay: false, phase: 'LOBBY', autoOpenAt: null });
    expect(step(next, start)).toMatchObject({ phase: 'QUESTION', questionIndex: 0 });
  });
});

describe('rounds', () => {
  it('Start shows round 1 with the buzzers locked, and Open opens it', () => {
    const room = step(lobby(), start);
    expect(room).toMatchObject({ phase: 'QUESTION', questionIndex: 0, openingCounter: 0 });
    expect(step(room, press('p1'))).toBe(room);
    expect(step(room, open)).toMatchObject({ phase: 'OPEN', questionIndex: 0, openingCounter: 1 });
  });

  it('Open after a round starts the next one, opened, with a clean slate', () => {
    const ended = play(buzzed(), correct);
    expect(ended.phase).toBe('REVEAL');
    const next = step(ended, open);
    expect(next).toMatchObject({
      phase: 'OPEN',
      questionIndex: 1,
      openingCounter: 2,
      buzzes: [],
      winnerId: null,
      lockedOut: [],
      judgements: [],
      undo: [],
    });
    expect(next.players.p1?.score).toBe(1);
  });

  it('goes on past any set size, and keeps only the current round in memory', () => {
    let room = opened();
    for (let round = 0; round < 150; round++) {
      room = play(buzz(room), correct);
      expect(room.judgements).toHaveLength(1);
      room = step(room, open);
    }
    expect(room).toMatchObject({ phase: 'OPEN', questionIndex: 150 });
    expect(room.players.p1?.score).toBe(150);
  });

  it('a player who joins between rounds can buzz in the next', () => {
    const joined = step(play(buzzed(), correct), {
      type: 'player:join',
      playerId: 'late',
      name: 'Late',
    });
    expect(buzz(step(joined, open), 'late').winnerId).toBe('late');
  });

  it('refuses Open while the buzzers are open or a buzz waits for the host', () => {
    expect(error(opened(), open)).toBe(WRONG_PHASE_ERROR);
    expect(error(buzzed(), open)).toBe(WRONG_PHASE_ERROR);
  });

  it.each<[string, Action]>([
    ['Half', { type: 'host:judge', result: 'half' }],
    ['Next', { type: 'host:next' }],
    ['Previous', { type: 'host:prev' }],
    ['a board pick', { type: 'host:pick', questionIndex: 0 }],
  ])('refuses %s', (_, action) => {
    expect(error(buzzed(), action)).toBe(FREE_PLAY_ERROR);
  });

  it('refuses Next and Previous between rounds too', () => {
    const ended = play(buzzed(), correct, open, clear);
    expect(ended).toMatchObject({ phase: 'REVEAL', questionIndex: 1 });
    expect(error(ended, { type: 'host:next' })).toBe(FREE_PLAY_ERROR);
    expect(error(ended, { type: 'host:prev' })).toBe(FREE_PLAY_ERROR);
  });

  it('End game keeps the scores from any point of a round', () => {
    const final = play(buzzed(), correct, open, { type: 'host:end' });
    expect(final.phase).toBe('FINAL');
    expect(final.players).toMatchObject({ p1: { score: 1 }, p2: { score: 0 }, p3: { score: 0 } });
  });
});

describe('judging a round', () => {
  it.each([1, 5, 10, 100] as const)('Correct gives %i and locks the buzzers', (freePlayPoints) => {
    const { room, effects } = ok(reduce(buzzed({ freePlayPoints }), correct, NOW));
    expect(room).toMatchObject({ phase: 'REVEAL', winnerId: 'p1', questionIndex: 0 });
    expect(scores(room)).toEqual([freePlayPoints, 0, 0]);
    expect(effects).toEqual([
      { type: 'fx', fx: { kind: 'correct', playerId: 'p1', points: freePlayPoints } },
    ]);
  });

  it('a change of points counts from the next judgement', () => {
    const room = play(buzzed(), { type: 'host:settings', settings: { freePlayPoints: 10 } });
    expect(scores(step(room, correct))).toEqual([10, 0, 0]);
  });

  it('Wrong locks the player out and reopens the same round for the rest after 1.5 s', () => {
    const judged = ok(reduce(buzzed(), wrong, NOW));
    expect(judged.room).toMatchObject({ phase: 'BUZZED', lockedOut: ['p1'] });
    expect(scores(judged.room)).toEqual([0, 0, 0]);
    const at = NOW + REOPEN_DELAY_MS;
    const reopened = step(judged.room, scheduled(judged.effects, 'reopen'), at);
    expect(reopened).toMatchObject({ phase: 'OPEN', questionIndex: 0, openingCounter: 2 });
    expect(step(reopened, press('p1'))).toBe(reopened);
    expect(buzz(reopened, 'p2').winnerId).toBe('p2');
  });

  it('Wrong costs the points of a round with the penalty on', () => {
    expect(scores(step(buzzed({ wrongPenalty: true, freePlayPoints: 5 }), wrong))).toEqual([
      -5, 0, 0,
    ]);
  });

  it('Wrong with nobody left ends the round, and the next one lets everyone back in', () => {
    const alone = (room: Room) => withPlayers(room, [room.players.p1!]);
    const ended = step(alone(buzzed()), wrong);
    expect(ended).toMatchObject({ phase: 'REVEAL', lockedOut: ['p1'] });
    expect(buzz(step(ended, open)).winnerId).toBe('p1');
  });
});

describe('Clear and the buzz time', () => {
  it('Clear drops the buzz with no points and locks the buzzers', () => {
    const { room, effects } = ok(reduce(buzzed(), clear, NOW));
    expect(room).toMatchObject({ phase: 'REVEAL', winnerId: null, buzzes: [], judgements: [] });
    expect(scores(room)).toEqual([0, 0, 0]);
    expect(effects).toEqual([]);
  });

  it('Clear closes open buzzers and an unfinished window; its late timer does nothing', () => {
    expect(step(opened(), clear).phase).toBe('REVEAL');
    const pressed = ok(reduce(opened(), press('p1'), NOW));
    const cleared = step(pressed.room, clear);
    expect(cleared.phase).toBe('REVEAL');
    expect(step(cleared, scheduled(pressed.effects, 'windowClosed'))).toBe(cleared);
  });

  it('Clear during the wait after Wrong ends the round; the reopen does nothing', () => {
    const judged = ok(reduce(buzzed(), wrong, NOW));
    const cleared = step(judged.room, clear);
    expect(cleared).toMatchObject({ phase: 'REVEAL', reopenAt: null });
    expect(step(cleared, scheduled(judged.effects, 'reopen'))).toBe(cleared);
  });

  it('the buzz time running out ends the round', () => {
    const shown = step(lobby({ buzzSeconds: 5 }), start);
    const { effects, room } = ok(reduce(shown, open, NOW));
    const ended = ok(reduce(room, scheduled(effects, 'buzzTimeUp'), NOW + 5000));
    expect(ended.room).toMatchObject({ phase: 'REVEAL', buzzTimer: null });
    expect(ended.effects).toEqual([{ type: 'fx', fx: { kind: 'buzzTimeUp' } }]);
  });
});

describe('undo', () => {
  it('returns to the judged buzz after Correct', () => {
    const before = buzzed();
    const ended = step(before, correct);
    expect(canUndo(ended)).toBe(true);
    const undone = step(ended, undo);
    expect(undone).toMatchObject({ phase: 'BUZZED', winnerId: 'p1', buzzes: before.buzzes });
    expect(scores(undone)).toEqual([0, 0, 0]);
    expect(scores(step(undone, correct))).toEqual([1, 0, 0]);
  });

  it('is refused once the next round has started', () => {
    const next = play(buzzed(), correct, open);
    expect(canUndo(next)).toBe(false);
    expect(reduce(next, undo, NOW).ok).toBe(false);
    expect(reduce(play(next, clear), undo, NOW).ok).toBe(false);
  });
});

describe('auto-open', () => {
  const auto = { autoOpenBuzzers: true };

  it('opens round 1 on Start, with no title-card wait', () => {
    const { room, effects } = ok(reduce(lobby(auto), start, NOW));
    expect(room).toMatchObject({ phase: 'OPEN', questionIndex: 0, autoOpenAt: null });
    expect(effects).toEqual([]);
  });

  const alone = (room: Room) => withPlayers(room, [room.players.p1!]);
  it.each<[string, Room, Action]>([
    ['Correct', buzzed(auto), correct],
    ['Clear of a buzz', buzzed(auto), clear],
    ['Wrong with nobody left', alone(buzzed(auto)), wrong],
  ])('opens the next round 1.5 s after %s', (_, room, action) => {
    const ended = ok(reduce(room, action, NOW));
    const at = NOW + REOPEN_DELAY_MS;
    expect(ended.room).toMatchObject({ phase: 'REVEAL', questionIndex: 0, autoOpenAt: at });
    const next = step(ended.room, scheduled(ended.effects, 'autoOpen'), at);
    expect(next).toMatchObject({
      phase: 'OPEN',
      questionIndex: 1,
      autoOpenAt: null,
      lockedOut: [],
    });
  });

  it('waits for the host after Clear with no buzz', () => {
    const { room, effects } = ok(reduce(opened(auto), clear, NOW));
    expect(room).toMatchObject({ phase: 'REVEAL', autoOpenAt: null });
    expect(schedules(effects)).toEqual([]);
  });

  it('waits for the host after a round nobody buzzed in, so an empty room never loops', () => {
    const begun = ok(reduce(lobby({ ...auto, buzzSeconds: 5 }), start, NOW));
    const ended = ok(reduce(begun.room, scheduled(begun.effects, 'buzzTimeUp'), NOW + 5000));
    expect(ended.room).toMatchObject({ phase: 'REVEAL', autoOpenAt: null });
    expect(schedules(ended.effects)).toEqual([]);
  });

  it('waits for the host when the winner leaves and nobody else can buzz', () => {
    const { room, effects } = ok(
      reduce(alone(buzzed(auto)), { type: 'player:leave', playerId: 'p1' }, NOW),
    );
    expect(room).toMatchObject({ phase: 'REVEAL', autoOpenAt: null });
    expect(schedules(effects)).toEqual([]);
  });

  it('does nothing late: the host opened first, undid the judgement or ended the game', () => {
    const ended = ok(reduce(buzzed(auto), correct, NOW));
    const timer = scheduled(ended.effects, 'autoOpen');
    for (const action of [open, undo, { type: 'host:end' } as const]) {
      const moved = step(ended.room, action);
      expect(moved.autoOpenAt).toBeNull();
      expect(step(moved, timer)).toBe(moved);
    }
  });

  it('an undone judgement’s timer does not open the round a second judgement ended', () => {
    const first = ok(reduce(buzzed(auto), correct, NOW));
    const undone = step(first.room, undo, NOW + 100);
    const again = ok(reduce(undone, clear, NOW + 700));
    expect(step(again.room, scheduled(first.effects, 'autoOpen'))).toBe(again.room);
    expect(step(again.room, scheduled(again.effects, 'autoOpen')).phase).toBe('OPEN');

    const off = step(undone, { type: 'host:settings', settings: { autoOpenBuzzers: false } });
    const manual = step(off, correct, NOW + 700);
    expect(step(manual, scheduled(first.effects, 'autoOpen'))).toBe(manual);
  });
});

describe('false starts', () => {
  const strict = { falseStartMs: 500 } as const;

  it('a press between rounds waits after the next opening, and only that player', () => {
    const ended = play(buzzed(strict), correct);
    const early = ok(reduce(ended, press('p2'), NOW));
    expect(early.room).toMatchObject({ phase: 'REVEAL', falseStarts: ['p2'] });
    expect(early.effects).toEqual([{ type: 'fx', fx: { kind: 'falseStart', playerId: 'p2' } }]);
    const next = step(early.room, open, NOW, 1000);
    expect(next).toMatchObject({ phase: 'OPEN', openedAt: 1000, falseStarts: ['p2'] });
    expect(step(next, press('p2', 1499))).toBe(next);
    expect(step(next, press('p1', 1499)).phase).toBe('COLLECTING');
    expect(step(next, press('p2', 1500)).phase).toBe('COLLECTING');
  });

  it('one from the last round does not carry over', () => {
    const early = play(step(lobby(strict), start), press('p2'), open);
    expect(early.falseStarts).toEqual(['p2']);
    const ended = play(buzz(early), correct);
    expect(ended.falseStarts).toEqual([]);
    expect(step(ended, open).falseStarts).toEqual([]);
  });

  it('a press between rounds is ignored with false starts off', () => {
    const ended = play(buzzed(), correct);
    expect(step(ended, press('p2'))).toBe(ended);
  });

  it('auto-open keeps them too', () => {
    const ended = ok(reduce(buzzed({ ...strict, autoOpenBuzzers: true }), correct, NOW));
    const early = step(ended.room, press('p2'));
    expect(step(early, scheduled(ended.effects, 'autoOpen')).falseStarts).toEqual(['p2']);
  });
});

describe('the automatic scoreboard', () => {
  it('never shows by itself at the Free play default', () => {
    let room = opened();
    for (let round = 0; round < 6; round++) {
      room = step(room, clear);
      expect(room.showScoreboard).toBe(false);
      room = step(room, open);
    }
  });

  it('counts rounds, shows as one ends and hides as the next opens', () => {
    const first = step(opened({ scoreboardEvery: 2 }), clear);
    expect(first.showScoreboard).toBe(false);
    const second = play(first, open, clear);
    expect(second).toMatchObject({ questionIndex: 1, showScoreboard: true });
    expect(step(second, open).showScoreboard).toBe(false);
    expect(step(second, { type: 'host:end' }).showScoreboard).toBe(true);
  });

  it('hides when the judgement that ended the round is undone', () => {
    const ended = step(buzzed({ scoreboardEvery: 1 }), correct);
    expect(ended.showScoreboard).toBe(true);
    expect(step(ended, undo).showScoreboard).toBe(false);
  });
});
