// Which wrong choices Claude's reply may keep (F203). Three good ones or none: a question with none
// plays as normal, and **Add choices** can fill it later.

import { CHOICE_TEXT_MAX, WRONG_CHOICES_MAX } from '../../shared/constants.js';
import { normaliseAnswer } from '../../shared/normaliseAnswer.js';

/** What the host notes accept: each phrase after "accept:" or "also accept:", up to the full stop. */
export function acceptedAnswers(hostNotes = ''): string[] {
  return [...hostNotes.matchAll(/accept:?\s+([^.]*)/gi)]
    .flatMap((match) => match[1]!.split(/,|\bor\b|\(|\)/))
    .map((text) => text.trim())
    .filter(Boolean);
}

/**
 * Three different choices from the model's raw list, trimmed, or undefined when fewer than three
 * are fit to show: blank, too long, or the same as the answer or one the host notes accept.
 */
export function wrongChoicesFor(
  raw: unknown,
  { answer, hostNotes }: { answer: string; hostNotes?: string | null | undefined },
): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const taken = new Set([answer, ...acceptedAnswers(hostNotes ?? '')].map(normaliseAnswer));
  const kept: string[] = [];
  for (const item of raw as unknown[]) {
    const text = typeof item === 'string' ? item.trim() : '';
    const key = normaliseAnswer(text);
    if (text === '' || text.length > CHOICE_TEXT_MAX || taken.has(key)) continue;
    taken.add(key);
    kept.push(text);
  }
  return kept.length < WRONG_CHOICES_MAX ? undefined : kept.slice(0, WRONG_CHOICES_MAX);
}
