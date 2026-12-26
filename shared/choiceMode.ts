/**
 * Reads a tap-to-answer Choice question (F84, gone since F199) as a buzz question: the choice marked
 * correct is its answer and the rest are its wrong choices. Anything else comes back as it is, so
 * this can run before a schema and on sets saved in the browser. With no choice marked, all of them
 * stay as wrong choices and the answer is left for the host to write.
 */
export function withoutChoiceMode<T>(question: T): T {
  if (typeof question !== 'object' || question === null) return question;
  const { mode, choices, correctChoice, ...rest } = question as Record<string, unknown>;
  if (mode !== 'choice') return question;
  const list: unknown[] = Array.isArray(choices) ? choices : [];
  const correct = typeof correctChoice === 'number' ? list[correctChoice] : undefined;
  // A blank one is a choice the host never wrote.
  const wrong = list.filter(
    (text, index) =>
      (correct === undefined || index !== correctChoice) &&
      !(typeof text === 'string' && text.trim() === ''),
  );
  return {
    ...rest,
    ...(correct !== undefined && { answer: correct }),
    ...(wrong.length > 0 && { wrongChoices: wrong }),
  } as T;
}
