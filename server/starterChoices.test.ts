import { describe, expect, it } from 'vitest';
import { normaliseAnswer } from '../shared/normaliseAnswer.js';
import { questionSetSchema } from '../shared/schemas.js';
import { STARTER_SETS } from '../shared/starterSets/index.js';
import type { Question, QuestionSet } from '../shared/types.js';
import { STARTER_CHOICES, withStarterChoices } from './starterChoices.js';

const questions = STARTER_SETS.flatMap((set) => set.questions);
const wrongFor = (id: string) => [...STARTER_CHOICES.get(id)!];

/** What the host notes accept: each phrase after "accept:" or "also accept:", up to the full stop. */
function accepted({ hostNotes = '' }: Question): string[] {
  return [...hostNotes.matchAll(/accept:?\s+([^.]*)/gi)]
    .flatMap((match) => match[1]!.split(/,|\bor\b|\(|\)/))
    .map(normaliseAnswer)
    .filter(Boolean);
}

describe('STARTER_CHOICES', () => {
  it('has three for each of the 900 starter questions, and for no other', () => {
    expect([...STARTER_CHOICES.keys()]).toEqual(questions.map((q) => q.id));
    for (const [id, choices] of STARTER_CHOICES) expect(choices, id).toHaveLength(3);
  });

  it('none repeats the answer, another choice or an answer the host notes accept', () => {
    for (const q of questions) {
      const right = [q.answer, ...accepted(q)].map(normaliseAnswer);
      const wrong = wrongFor(q.id).map(normaliseAnswer);
      expect(new Set(wrong).size, q.id).toBe(3);
      for (const choice of wrong) expect(right, `${q.id}: ${choice}`).not.toContain(choice);
    }
  });

  it('every filled set is valid as it is', () => {
    for (const set of withStarterChoices([...STARTER_SETS])) {
      expect(questionSetSchema.parse(set), set.id).toEqual(set);
      for (const q of set.questions) expect(q.wrongChoices, q.id).toEqual(wrongFor(q.id));
    }
  });
});

describe('withStarterChoices', () => {
  const lions = STARTER_SETS[0]!;
  const first = lions.questions[0]!;
  const fill = (question: Question, id = lions.id): Question =>
    withStarterChoices([{ ...lions, id, questions: [question] }])[0]!.questions[0]!;

  it('fills a question that reads as it shipped, in any set, whatever its notes and points', () => {
    const changed = { ...first, points: 500, hostNotes: 'New notes' };
    expect(fill(changed, 'moved')).toEqual({ ...changed, wrongChoices: wrongFor(first.id) });
  });

  it('leaves an edited question, a typed one, one with choices and one of its own', () => {
    for (const question of [
      { ...first, text: `${first.text} Really?` },
      { ...first, answer: 'Tiger' },
      { ...first, mode: 'typed' as const },
      { ...first, wrongChoices: ['Bear'] },
      { ...first, id: 'other' },
    ]) {
      expect(fill(question)).toBe(question);
    }
  });

  it('hands back the same sets when there is nothing to add', () => {
    const once: QuestionSet[] = withStarterChoices([...STARTER_SETS]);
    expect(withStarterChoices(once)).toBe(once);
  });
});
