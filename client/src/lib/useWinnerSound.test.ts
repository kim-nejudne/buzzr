// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Fx, PlayerView } from '../../../shared/types.js';
import { resetRoomStore, useRoomStore } from './roomStore.js';
import { cycleSoundLevel, resetSounds, soundUrl } from './sounds.js';
import { useWinnerSound } from './useWinnerSound.js';

const howler = vi.hoisted(() => ({
  created: [] as string[],
  play: vi.fn(),
  volume: vi.fn(),
}));

vi.mock('howler', () => ({
  Howl: class {
    play = howler.play;
    constructor({ src }: { src: string[] }) {
      howler.created.push(...src);
    }
  },
  Howler: { ctx: { state: 'running' }, volume: howler.volume },
}));

beforeEach(() => {
  resetSounds();
  resetRoomStore();
  localStorage.clear();
  howler.created.length = 0;
  howler.play.mockClear();
  howler.volume.mockClear();
  vi.spyOn(console, 'debug').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const view = (overrides: Partial<PlayerView> = {}) =>
  ({ freePlay: true, screenConnected: false, me: { id: 'p1' }, ...overrides }) as PlayerView;

/** What `useRoomSocket` does with an `fx` event. */
const fire = (fx: Fx) =>
  act(() => useRoomStore.setState((s) => ({ fx: { fx, seq: (s.fx?.seq ?? 0) + 1 } })));
const buzz = (playerId: string): Fx => ({ kind: 'buzz', playerId, gaps: [] });

async function phone(overrides: Partial<PlayerView> = {}) {
  const hook = renderHook((props: PlayerView) => useWinnerSound(props), {
    initialProps: view(overrides),
  });
  // Howler's dynamic import settles.
  await act(() => vi.dynamicImportSettled());
  return hook;
}

describe('useWinnerSound (F189)', () => {
  it('plays the buzz sound on the winner’s phone, once per win', async () => {
    const { rerender } = await phone();
    expect(howler.created).toEqual([soundUrl('buzz')]);
    fire(buzz('p1'));
    expect(howler.play).toHaveBeenCalledOnce();
    // The snapshots that follow are not another win.
    rerender(view({ phase: 'BUZZED' }));
    rerender(view({ phase: 'REVEAL', screenConnected: true }));
    rerender(view({ phase: 'REVEAL' }));
    expect(howler.play).toHaveBeenCalledOnce();
    fire(buzz('p1'));
    expect(howler.play).toHaveBeenCalledTimes(2);
  });

  it('stays silent for another player’s win and for every other event', async () => {
    await phone();
    fire(buzz('p2'));
    fire({ kind: 'correct', playerId: 'p1', points: 1 });
    fire({ kind: 'wrong', playerId: 'p1' });
    fire({ kind: 'practice', playerId: 'p1' });
    fire({ kind: 'join', playerId: 'p1' });
    expect(howler.play).not.toHaveBeenCalled();
  });

  it('stays silent while a Screen is connected, and does not catch up when it leaves', async () => {
    const { rerender } = await phone({ screenConnected: true });
    fire(buzz('p1'));
    rerender(view());
    expect(howler.play).not.toHaveBeenCalled();
    fire(buzz('p1'));
    expect(howler.play).toHaveBeenCalledOnce();
  });

  it('muted plays at volume 0, on this device only', async () => {
    cycleSoundLevel();
    cycleSoundLevel();
    await phone();
    expect(howler.volume).toHaveBeenLastCalledWith(0);
  });

  it('a page that opens after the win does not replay it', async () => {
    fire(buzz('p1'));
    await phone();
    expect(howler.play).not.toHaveBeenCalled();
  });

  it('loads and plays nothing in a question-set game, and loads when it turns to Free play', async () => {
    const { rerender } = await phone({ freePlay: false });
    fire(buzz('p1'));
    expect(howler.created).toEqual([]);
    expect(howler.volume).not.toHaveBeenCalled();
    rerender(view());
    await act(() => vi.dynamicImportSettled());
    expect(howler.created).toEqual([soundUrl('buzz')]);
    expect(howler.play).not.toHaveBeenCalled();
  });
});
