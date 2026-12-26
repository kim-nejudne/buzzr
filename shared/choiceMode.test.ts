import { describe, expect, it } from 'vitest';
import { withoutChoiceMode } from './choiceMode.js';

const base = { id: 'q1', text: 'Capital of France?', points: 100 };

describe('withoutChoiceMode', () => {
  it('makes the correct choice the answer and keeps the others, without the blank ones', () => {
    const old = { ...base, answer: 'stale', mode: 'choice', choices: ['Lyon', ' ', 'Paris'] };
    expect(withoutChoiceMode({ ...old, correctChoice: 2 })).toEqual({
      ...base,
      answer: 'Paris',
      wrongChoices: ['Lyon'],
    });
  });

  it('keeps every choice when none is marked, or the mark points past the list', () => {
    const old = { ...base, answer: '', mode: 'choice', choices: ['Lyon', 'Paris'] };
    const kept = { ...base, answer: '', wrongChoices: ['Lyon', 'Paris'] };
    expect(withoutChoiceMode(old)).toEqual(kept);
    expect(withoutChoiceMode({ ...old, correctChoice: 5 })).toEqual(kept);
  });

  it('hands back anything else as it is', () => {
    const typed = { ...base, answer: 'Paris', mode: 'typed' };
    for (const value of [typed, { ...base, answer: 'Paris' }, null, undefined, 'text', 3]) {
      expect(withoutChoiceMode(value)).toBe(value);
    }
  });
});
