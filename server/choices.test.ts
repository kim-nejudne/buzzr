import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../shared/constants.js';
import type { Room, RoomSettings } from '../shared/types.js';
import { shuffledChoices } from './choices.js';
import { reduce, type Action } from './reducer.js';
import { T0, makePlayer, makeQuestion, makeRoom, makeSet, withPlayers } from './test/rooms.js';
import { toView } from './views.js';

const NOW = T0 + 10_000;

function step(room: Room, ...actions: Action[]): Room {
  return actions.reduce((r, action) => {
    const result = reduce(r, action, NOW);
    if (!result.ok) throw new Error(result.error);
    return result.room;
  }, room);
}

const WRONG = ['Lyon', 'Nice', 'Metz'];
const ALL = ['Paris', ...WRONG];

/** Questions 1 and 2 have choices (Paris correct), 3 has none, 4 is typed. In the lobby. */
function lobby(settings: Partial<RoomSettings> = {}): Room {
  const set = makeSet(4);
  for (const n of [1, 2]) {
    set.questions[n - 1] = makeQuestion(n, { answer: 'Paris', wrongChoices: WRONG, points: 200 });
  }
  set.questions[3] = makeQuestion(4, { mode: 'typed', wrongChoices: WRONG });
  return withPlayers(
    makeRoom({ set, settings: { ...DEFAULT_SETTINGS, multipleChoice: true, ...settings } }),
    [makePlayer('p1', { joinedAt: T0 + 1 }), makePlayer('p2', { joinedAt: T0 + 2 })],
  );
}
const started = (settings?: Partial<RoomSettings>) => step(lobby(settings), { type: 'host:start' });
const toggle = (multipleChoice: boolean): Action => ({
  type: 'host:settings',
  settings: { multipleChoice },
});
const screen = (room: Room) => toView(room, 'screen').choices;
const buzz: Action = { type: 'player:buzz', playerId: 'p1', receivedAt: 5_000 };
const windowClosed = (room: Room): Action => ({
  type: 'windowClosed',
  questionIndex: room.questionIndex,
  openingCounter: room.openingCounter,
});

describe('which questions show choices', () => {
  it('none with the switch off, which is the default', () => {
    expect(DEFAULT_SETTINGS.multipleChoice).toBe(false);
    const room = started({ multipleChoice: false });
    expect(screen(room)).toBeNull();
    expect(toView(room, 'host').choices).toBeNull();
  });

  it('a buzz question with wrong choices; not one without, a typed one, the lobby or the end', () => {
    expect(screen(lobby())).toBeNull();
    const room = started();
    expect([...screen(room)!.texts].sort()).toEqual([...ALL].sort());
    expect(screen({ ...room, questionIndex: 2 })).toBeNull();
    expect(screen({ ...room, questionIndex: 3 })).toBeNull();
  });

  it.each([true, false])('a switch to %s waits for the next question', (on) => {
    let room = step(started({ multipleChoice: !on }), toggle(on));
    expect(room.settings.multipleChoice).toBe(on);
    expect(screen(room) !== null).toBe(!on);
    room = step(room, { type: 'host:open' }, { type: 'host:reveal' });
    expect(screen(room) !== null).toBe(!on);
    room = step(room, { type: 'host:next' });
    expect(screen(room) !== null).toBe(on);
  });

  it('holds with auto-open, on question 1 and after Next', () => {
    let room = started({ autoOpenBuzzers: true });
    expect(screen(room)).not.toBeNull();
    room = step(room, { type: 'host:open' }, { type: 'host:reveal' }, { type: 'host:next' });
    expect(room.phase).toBe('OPEN');
    expect(screen(room)).not.toBeNull();
  });
});

describe('the order of the choices', () => {
  it('stays the same for the whole game, also after Previous', () => {
    const room = started();
    const first = screen(room)!.texts;
    expect(screen(step(room, { type: 'host:open' }))!.texts).toEqual(first);
    const back = step(room, { type: 'host:reveal' }, { type: 'host:next' }, { type: 'host:prev' });
    expect(screen(back)!.texts).toEqual(first);
  });

  it('puts the answer in every place about equally often', () => {
    const places = [0, 0, 0, 0];
    for (let game = 1; game <= 400; game++) {
      const room = { ...started(), gameNumber: game };
      places[shuffledChoices(room, room.set.questions[0]!)!.correct]! += 1;
    }
    for (const count of places) expect(count).toBeGreaterThan(60);
  });

  it('does not depend on which choice is right, so it cannot be worked back', () => {
    const room = started();
    const question = room.set.questions[0]!;
    const swapped = { ...question, answer: 'Lyon', wrongChoices: ['Paris', 'Nice', 'Metz'] };
    expect(shuffledChoices(room, swapped)!.texts).toEqual(shuffledChoices(room, question)!.texts);
  });
});

describe('who learns the right one', () => {
  it('the host always, the Screen at REVEAL only, a phone never', () => {
    let room = started();
    const right = toView(room, 'host').choices!;
    expect(right.texts[right.correct]).toBe('Paris');
    const hidden = (r: Room) => {
      expect(screen(r)).toEqual({ texts: right.texts });
      expect(JSON.stringify(toView(r, 'screen'))).not.toContain('"answer"');
      expect(JSON.stringify(toView(r, 'screen'))).not.toContain('wrongChoices');
    };
    hidden(room);
    room = step(room, { type: 'host:open' });
    hidden(room);
    room = step(room, buzz);
    room = step(room, windowClosed(room));
    expect(room.phase).toBe('BUZZED');
    hidden(room);
    const phone = JSON.stringify(toView(room, 'player', 'p1'));
    for (const text of ALL) expect(phone).not.toContain(text);
    room = step(room, { type: 'host:reveal' });
    expect(screen(room)).toEqual(right);
    expect(toView(room, 'player', 'p1')).not.toHaveProperty('choices');
  });
});

describe('playing one', () => {
  it('is a buzz question: buzzers open, the host judges, and the points are as always', () => {
    let room = step(started({ wrongPenalty: true }), { type: 'host:open' });
    expect(room.phase).toBe('OPEN');
    expect(toView(room, 'player', 'p1').canBuzz).toBe(true);
    room = step(room, buzz);
    room = step(room, windowClosed(room), { type: 'host:judge', result: 'correct' });
    expect(room.players.p1!.score).toBe(200);
    expect(room.phase).toBe('REVEAL');
  });

  it('takes no tapped or typed answer', () => {
    const room = step(started(), { type: 'host:open' });
    const result = reduce(room, { type: 'player:answer', playerId: 'p1', text: 'Paris' }, NOW);
    expect(result.ok).toBe(false);
  });
});
