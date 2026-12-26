// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Difficulty, QuestionSet } from '../../../shared/types.js';
import { resetBuiltInSets } from '../lib/builtInSets.js';
import { categoryLevels } from '../lib/useNextLevel.js';
import { NextLevel } from './NextLevel.js';

const set = (id: string, category?: string, difficulty?: Difficulty): QuestionSet => ({
  id,
  schemaVersion: 1,
  title: id,
  category,
  difficulty,
  questions: [{ id: 'q1', text: 'Q', answer: 'A', points: 100 }],
  createdAt: 0,
  updatedAt: 0,
});
const LIBRARY = [
  set('animals-easy', 'Animals', 'easy'),
  set('movies-easy', 'Movies', 'easy'),
  set('animals-hard', ' animals ', 'hard'),
  set('animals-medium', 'Animals', 'medium'),
  set('movies-hard', 'Movies', 'hard'),
  set('mixed', 'Animals'),
];
const room = (id: string, over: object = {}) => {
  const played = LIBRARY.find((s) => s.id === id);
  return {
    code: 'WXYZ',
    phase: 'FINAL' as const,
    freePlay: false,
    setId: id,
    category: played?.category ?? null,
    difficulty: played?.difficulty ?? null,
    ...over,
  };
};
const notices: string[] = [];
const show = (view: ReturnType<typeof room>, layout: 'card' | 'bar' = 'card') =>
  render(
    <NextLevel
      view={view}
      hostToken="token"
      onNotice={(message) => notices.push(message)}
      layout={layout}
      buttonClassName=""
    />,
  );
const buttons = () => screen.queryAllByRole('button').map((button) => button.textContent);
const button = (name: string | RegExp) => screen.getByRole('button', { name });

/** The PUT that sets up the next game, answered with `status` once released. */
function stubPut(status = 200) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => {
    await held;
    return Response.json(status === 200 ? { ok: true } : { error: 'No' }, { status });
  });
  vi.stubGlobal('fetch', fetch);
  const sent = () => JSON.parse(fetch.mock.calls[0]![1]!.body as string) as unknown;
  return { fetch, release: () => act(async () => release()), sent };
}

beforeEach(() => resetBuiltInSets({ sets: LIBRARY, sampleHidden: true, categoryEmoji: {} }));
afterEach(() => {
  cleanup();
  resetBuiltInSets();
  vi.unstubAllGlobals();
  notices.length = 0;
});

describe('categoryLevels', () => {
  it('gives the category’s levels Easy to Hard, whatever their order and spelling', () => {
    const found = categoryLevels(LIBRARY, 'animals-hard')!;
    expect(found.finished).toBe('hard');
    expect(found.levels.map(({ level, set }) => [level, set.id])).toEqual([
      ['easy', 'animals-easy'],
      ['medium', 'animals-medium'],
      ['hard', 'animals-hard'],
    ]);
  });

  it('is null for a set with no level and for one that is not built in', () => {
    expect(categoryLevels(LIBRARY, 'mixed')).toBeNull();
    expect(categoryLevels(LIBRARY, 'my-copy')).toBeNull();
  });
});

describe.each(['card', 'bar'] as const)('NextLevel in the %s', (layout) => {
  it('offers every level, the finished one marked', async () => {
    show(room('animals-easy'), layout);
    await screen.findByRole('group', { name: /^Play Animals again/ });
    expect(buttons()).toEqual(['Easy', 'Medium', 'Hard']);
    expect(button('Easy, just played').className).toContain('bg-accent-2');
    expect(button('Medium').className).not.toContain('bg-accent-2');
  });

  it('leaves out a level the category lacks', async () => {
    show(room('movies-hard'), layout);
    await screen.findByRole('group', { name: /^Play Movies again/ });
    expect(buttons()).toEqual(['Easy', 'Hard']);
  });

  it('a level loads at once with the scores kept, and only once', async () => {
    const put = stubPut();
    show(room('animals-easy'), layout);
    fireEvent.click(await screen.findByRole('button', { name: 'Medium' }));
    fireEvent.click(button('Hard'));
    await waitFor(() => expect(put.fetch).toHaveBeenCalledOnce());
    expect(put.sent()).toMatchObject({ keepScores: true, set: { id: 'animals-medium' } });
    expect((button('Hard') as HTMLButtonElement).disabled).toBe(true);
    await put.release();
    expect(notices).toEqual([]);
  });

  it('the finished level asks first, then replays with the scores kept', async () => {
    const put = stubPut();
    show(room('animals-easy'), layout);
    fireEvent.click(await screen.findByRole('button', { name: 'Easy, just played' }));
    expect(buttons()).toEqual(['Replay Easy', 'Cancel']);
    expect(document.activeElement).toBe(button('Replay Easy'));
    expect(put.fetch).not.toHaveBeenCalled();
    fireEvent.click(button('Cancel'));
    expect(buttons()).toEqual(['Easy', 'Medium', 'Hard']);
    fireEvent.click(button('Easy, just played'));
    fireEvent.click(button('Replay Easy'));
    await waitFor(() => expect(put.fetch).toHaveBeenCalledOnce());
    expect(put.sent()).toMatchObject({ keepScores: true, set: { id: 'animals-easy' } });
    await put.release();
  });

  it('says so when another device was first, and lets the host try again', async () => {
    const put = stubPut(409);
    show(room('animals-easy'), layout);
    fireEvent.click(await screen.findByRole('button', { name: 'Hard' }));
    await put.release();
    await waitFor(() => expect(notices).toHaveLength(1));
    expect(notices[0]).toMatch(/already/);
    expect((button('Hard') as HTMLButtonElement).disabled).toBe(false);
  });

  it.each([
    [
      'a My set copied from a built-in',
      room('my-copy', { category: 'Animals', difficulty: 'easy' }),
    ],
    ['a set with no level', room('mixed')],
    ['Free play', room('animals-easy', { freePlay: true })],
    ['a game still on', room('animals-easy', { phase: 'REVEAL' })],
  ])('shows nothing after %s', async (_, view) => {
    show(view as ReturnType<typeof room>, layout);
    await act(async () => {});
    expect(buttons()).toEqual([]);
  });

  it('shows nothing when the built-in sets can’t be fetched', async () => {
    resetBuiltInSets();
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    show(room('animals-easy'), layout);
    await act(async () => {});
    expect(buttons()).toEqual([]);
    expect(notices).toEqual([]);
  });
});
