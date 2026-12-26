// The order of a question's choices in one game (F199).

import type { Question, Room } from '../shared/types.js';

/** FNV-1a, 32 bits. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** mulberry32: numbers in [0, 1) that depend on `seed` alone. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The choices the current question shows, or null when it shows none: Multiple choice was off when
 * the question came up, or it is typed or has no wrong choices. The order comes from the room, the
 * game and the question, so it holds through a reconnect or Previous and changes in the next game.
 * They are sorted before the shuffle: the seed is not secret, and must not give the answer away.
 */
export function shuffledChoices(
  room: Room,
  question: Question | null,
): { texts: string[]; correct: number } | null {
  if (!room.showChoices || !question?.wrongChoices?.length || question.mode === 'typed')
    return null;
  const texts = [question.answer, ...question.wrongChoices].sort();
  const next = random(hash(`${room.code}:${room.gameNumber}:${question.id}`));
  for (let i = texts.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [texts[i], texts[j]] = [texts[j]!, texts[i]!];
  }
  return { texts, correct: texts.indexOf(question.answer) };
}
