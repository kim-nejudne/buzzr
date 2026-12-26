/**
 * The key two answers or choices share when they should count as the same: case, accents and
 * spacing are ignored, so "  Beyoncé " and "beyonce" match. Punctuation still counts.
 */
export function normaliseAnswer(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
