import { describe, expect, it } from 'vitest';
import {
  addChoices,
  type ChoiceChecker,
  type ChoiceItem,
  type ChoicesRequest,
  type ChoiceWriter,
} from './addChoices.js';
import { GenerationCancelled, GenerationError, type LevelStage } from './generator.js';
import { pricedUsage } from './pricing.js';

const usage = () =>
  pricedUsage('claude-sonnet-5-5', {
    inputTokens: 1000,
    outputTokens: 100,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    searches: 0,
  });

const request = (count: number): ChoicesRequest => ({
  category: 'Rivers',
  difficulty: 'easy',
  questions: Array.from({ length: count }, (_, i) => ({
    id: `id${i + 1}`,
    text: `Question ${i + 1}?`,
    answer: `Answer ${i + 1}`,
  })),
});

const three = (tag: string) => [`${tag} a`, `${tag} b`, `${tag} c`];

function models(
  write: (item: ChoiceItem, call: number) => unknown = (q) => ({
    id: q.id,
    wrongChoices: three(q.id),
  }),
  judge: (item: ChoiceItem & { wrongChoices: string[] }) => unknown = (q) => ({
    id: q.id,
    verdict: 'ok',
    reason: 'fine',
  }),
) {
  const asked: string[][] = [];
  const checked: string[][] = [];
  const writer: ChoiceWriter = {
    writeChoices: async ({ questions }) => {
      asked.push(questions.map((q) => q.id));
      return { choices: questions.map((q) => write(q, asked.length)), usage: usage() };
    },
  };
  const checker: ChoiceChecker = {
    checkChoices: async (items) => {
      checked.push(items.map((q) => q.id));
      return { verdicts: items.map(judge), usage: usage() };
    },
  };
  return { writer, checker, asked, checked };
}

describe('addChoices', () => {
  it('gives every question the three the checker passed, with the usage of both calls', async () => {
    const m = models();
    const stages: LevelStage[] = [];
    const result = await addChoices(request(2), { ...m, onStage: (s) => stages.push(s) });
    expect([...result.choices]).toEqual([
      ['id1', three('id1')],
      ['id2', three('id2')],
    ]);
    expect(stages).toEqual(['writing', 'checking']);
    expect(result.usage.inputTokens).toBe(2000);
  });

  it('takes a fix, and writes dropped, malformed and missing ones again, only those', async () => {
    const m = models(
      (q, call) => {
        if (call === 1 && q.id === 'id2') return { id: q.id, wrongChoices: ['only one'] };
        if (call === 1 && q.id === 'id3') return 'nonsense';
        return { id: q.id, wrongChoices: three(`${q.id} try ${call}`) };
      },
      (q) => {
        if (q.id === 'id1') return { id: q.id, verdict: 'fix', wrongChoices: three('fixed') };
        if (q.id === 'id4' && q.wrongChoices[0]!.includes('try 1')) {
          return { id: q.id, verdict: 'drop' };
        }
        return { id: q.id, verdict: 'ok' };
      },
    );
    const { choices } = await addChoices(request(4), m);
    expect(m.asked).toEqual([
      ['id1', 'id2', 'id3', 'id4'],
      ['id2', 'id3', 'id4'],
    ]);
    expect(m.checked[0]).toEqual(['id1', 'id4']);
    expect(choices.get('id1')).toEqual(three('fixed'));
    expect(choices.get('id4')).toEqual(three('id4 try 2'));
    expect(choices.size).toBe(4);
  });

  it('leaves out a question whose fix is no good, after three rounds', async () => {
    const m = models(undefined, (q) => ({ id: q.id, verdict: 'fix', wrongChoices: [q.answer] }));
    const { choices } = await addChoices(request(1), m);
    expect(choices.size).toBe(0);
    expect(m.asked).toHaveLength(3);
  });

  it('asks for at most 30 questions a call', async () => {
    const m = models();
    const { choices } = await addChoices(request(70), m);
    expect(m.asked.map((ids) => ids.length)).toEqual([30, 30, 10]);
    expect(choices.size).toBe(70);
  });

  it('stops before the next call once cancelled, with what was spent', async () => {
    const controller = new AbortController();
    const m = models();
    const err = await addChoices(request(1), {
      ...m,
      onStage: () => controller.abort(),
      signal: controller.signal,
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GenerationCancelled);
    expect((err as GenerationError).usage.inputTokens).toBe(1000);
    expect(m.checked).toEqual([]);
  });

  it('adds up what was spent before an API error, and hides an unexpected one', async () => {
    const m = models();
    const failing = (err: Error) => ({
      ...m,
      checker: { checkChoices: () => Promise.reject(err) },
    });
    const api = addChoices(request(1), failing(new GenerationError('Busy.', usage())));
    await expect(api).rejects.toMatchObject({ message: 'Busy.', usage: { inputTokens: 2000 } });
    await expect(addChoices(request(1), failing(new Error('secret')))).rejects.toThrow(
      'Writing the choices failed unexpectedly. Try again.',
    );
  });
});
