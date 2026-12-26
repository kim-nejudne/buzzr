// Three wrong choices for each of the 900 starter questions (F202), by question id. They live here
// and not in `shared/starterSets`, which the phones download.

import { STARTER_SETS } from '../shared/starterSets/index.js';
import type { Question, QuestionSet } from '../shared/types.js';
import choices from './starterChoices.json' with { type: 'json' };

export const STARTER_CHOICES: ReadonlyMap<string, readonly string[]> = new Map(
  Object.entries(choices),
);

const STARTERS = new Map(STARTER_SETS.flatMap((set) => set.questions).map((q) => [q.id, q]));

function filled(question: Question): Question {
  if (question.wrongChoices !== undefined || question.mode === 'typed') return question;
  const starter = STARTERS.get(question.id);
  const wrongChoices = STARTER_CHOICES.get(question.id);
  // An edited question may be about something else by now, so its choices are the admin's to write.
  if (!starter || !wrongChoices) return question;
  if (question.text !== starter.text || question.answer !== starter.answer) return question;
  return { ...question, wrongChoices: [...wrongChoices] };
}

/**
 * `sets` with wrong choices added to every starter question that has none and still reads as it
 * shipped; `sets` itself when there is nothing to add, so a second start writes nothing.
 */
export function withStarterChoices(sets: QuestionSet[]): QuestionSet[] {
  let changed = false;
  const next = sets.map((set) => {
    const questions = set.questions.map(filled);
    if (questions.every((q, i) => q === set.questions[i])) return set;
    changed = true;
    return { ...set, questions };
  });
  return changed ? next : sets;
}
