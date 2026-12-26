import { CHOICE_COLORS, CHOICE_LETTERS } from '../../../shared/constants.js';
import type { ChoicesView } from '../../../shared/types.js';
import { LABEL } from '../lib/ui.js';
import { Icon } from './Icon.js';

/** A choice's letter on a square in its A–D colour, as on the Screen's tiles; ground type (F176). */
export function ChoiceLetter({ index, className = '' }: { index: number; className?: string }) {
  return (
    <span
      data-choice-letter
      style={{ backgroundColor: CHOICE_COLORS[index] }}
      className={`inline-grid size-7 shrink-0 place-items-center align-middle font-display text-lg leading-none text-bg ${className}`}
    >
      {CHOICE_LETTERS[index]}
    </span>
  );
}

/**
 * The choices the Screen shows, on the remote (F200): each with its letter in its colour, so the host
 * can match "B" to what was said. The correct one takes a blue ring and a check. The host view always
 * carries it; the read-aloud layout covers the answer, so it passes `showCorrect` only at REVEAL.
 */
export function ChoiceList({
  choices,
  showCorrect,
}: {
  choices: Required<ChoicesView>;
  showCorrect: boolean;
}) {
  return (
    <section aria-label="Choices" className="flex flex-col gap-1.5">
      <p className={LABEL}>Choices</p>
      <ol className="flex flex-col gap-1.5 lg:grid lg:grid-cols-2 lg:gap-2">
        {choices.texts.map((text, index) => {
          const correct = showCorrect && index === choices.correct;
          return (
            <li
              key={index}
              data-correct={correct || undefined}
              className={`flex items-center gap-2.5 rounded-control bg-shade px-2 py-1.5 ${
                correct ? 'ring-3 ring-accent-2' : ''
              }`}
            >
              <ChoiceLetter index={index} />
              <span className="min-w-0 flex-1 leading-snug font-semibold break-words">{text}</span>
              {correct && (
                <>
                  <span className="sr-only">, correct</span>
                  <Icon name="check" className="size-5 shrink-0 text-accent-2" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
