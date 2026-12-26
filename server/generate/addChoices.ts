// Wrong choices for questions that have none (F203): a writer gives three for each, a checker passes,
// fixes or drops them, and the ones still missing are written again for at most
// GENERATE_EXTRA_ROUNDS more rounds. The questions themselves never change. As in `generator.ts`,
// the models sit behind interfaces and anything malformed counts as missing.

import { z } from 'zod';
import { GENERATE_COUNT_MAX, GENERATE_EXTRA_ROUNDS } from '../../shared/constants.js';
import type { Difficulty } from '../../shared/types.js';
import { GenerationCancelled, GenerationError, type LevelStage } from './generator.js';
import { type Usage, addUsage, emptyUsage } from './pricing.js';
import { wrongChoicesFor } from './wrongChoices.js';

/** A question as the models see it, with an id to answer by. */
export interface ChoiceItem {
  id: string;
  text: string;
  answer: string;
  hostNotes?: string;
}

export interface ChoicesRequest {
  category: string;
  difficulty: Difficulty;
  questions: readonly ChoiceItem[];
}

export interface ChoiceWriter {
  /** Raw `{id, wrongChoices}` items. Throws a GenerationError on a refusal or API error. */
  writeChoices(request: ChoicesRequest): Promise<{ choices: unknown[]; usage: Usage }>;
}

export interface ChoiceChecker {
  /** Raw verdicts. Throws a GenerationError on a refusal or API error. */
  checkChoices(
    items: (ChoiceItem & { wrongChoices: string[] })[],
  ): Promise<{ verdicts: unknown[]; usage: Usage }>;
}

export interface ChoicesResult {
  /** The three wrong choices of each question that got them, by question id. */
  choices: Map<string, string[]>;
  usage: Usage;
}

const writtenSchema = z.object({ id: z.string(), wrongChoices: z.unknown() });
const verdictSchema = z.object({
  id: z.string(),
  verdict: z.enum(['ok', 'fix', 'drop']),
  wrongChoices: z.unknown().optional(),
});

/** The valid items by id, the first of a repeated id winning. */
function byId<T extends { id: string }>(schema: z.ZodType<T>, raw: unknown[]): Map<string, T> {
  const out = new Map<string, T>();
  for (const item of raw) {
    const parsed = schema.safeParse(item);
    if (parsed.success && !out.has(parsed.data.id)) out.set(parsed.data.id, parsed.data);
  }
  return out;
}

export async function addChoices(
  request: ChoicesRequest,
  deps: {
    writer: ChoiceWriter;
    checker: ChoiceChecker;
    onStage?: (stage: LevelStage) => void;
    signal?: AbortSignal;
  },
): Promise<ChoicesResult> {
  const choices = new Map<string, string[]>();
  let usage = emptyUsage();
  const stopIfCancelled = () => {
    if (deps.signal?.aborted) throw new GenerationCancelled(usage);
  };

  try {
    for (let round = 0; round <= GENERATE_EXTRA_ROUNDS; round++) {
      const left = request.questions.filter((q) => !choices.has(q.id));
      // A hand-made set may be long, so each call gets no more questions than a generated level has.
      for (let at = 0; at < left.length; at += GENERATE_COUNT_MAX) {
        const batch = left.slice(at, at + GENERATE_COUNT_MAX);
        stopIfCancelled();
        deps.onStage?.(round === 0 ? 'writing' : 'topping up');
        const draft = await deps.writer.writeChoices({ ...request, questions: batch });
        usage = addUsage(usage, draft.usage);
        const written = byId(writtenSchema, draft.choices);
        const items = batch.flatMap((q) => {
          const wrongChoices = wrongChoicesFor(written.get(q.id)?.wrongChoices, q);
          return wrongChoices ? [{ ...q, wrongChoices }] : [];
        });
        if (items.length === 0) continue;

        stopIfCancelled();
        if (round === 0) deps.onStage?.('checking');
        const checked = await deps.checker.checkChoices(items);
        usage = addUsage(usage, checked.usage);
        const verdicts = byId(verdictSchema, checked.verdicts);
        for (const item of items) {
          const verdict = verdicts.get(item.id);
          if (!verdict || verdict.verdict === 'drop') continue;
          const passed =
            verdict.verdict === 'fix'
              ? wrongChoicesFor(verdict.wrongChoices, item)
              : item.wrongChoices;
          if (passed) choices.set(item.id, passed);
        }
      }
    }
  } catch (err) {
    // Its usage is already the total.
    if (err instanceof GenerationCancelled) throw err;
    if (err instanceof GenerationError) {
      throw new GenerationError(err.message, addUsage(usage, err.usage), { cause: err });
    }
    throw new GenerationError('Writing the choices failed unexpectedly. Try again.', usage, {
      cause: err,
    });
  }
  return { choices, usage };
}
