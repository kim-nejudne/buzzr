import { useRef, useState } from 'react';
import { CHOICE_TEXT_MAX, WRONG_CHOICES_MAX } from '../../../shared/constants.js';
import type { Question } from '../../../shared/types.js';
import {
  addWrongChoice,
  canAddWrongChoice,
  removeWrongChoice,
  setWrongChoice,
  WRONG_CHOICE_BLANK,
  type QuestionErrors,
} from '../lib/setEditor.js';
import { BUTTON_ICON, BUTTON_SMALL, FIELD, FIELD_LABEL, LABEL } from '../lib/ui.js';
import { Icon } from './Icon.js';

interface WrongChoicesFieldProps {
  /** Prefix of the inputs' ids. */
  id: string;
  question: Question;
  errors: QuestionErrors;
  onChange: (question: Question) => void;
}

/**
 * A buzz question's wrong choices (F201): up to three, each removable, for games with Multiple
 * choice on. The answer is the right one, so it is not repeated here. A blank one is flagged once
 * left; one that repeats the answer or another choice at once, as the answer may be what changed.
 */
export function WrongChoicesField({ id, question, errors, onChange }: WrongChoicesFieldProps) {
  const choices = question.wrongChoices ?? [];
  const [left, setLeft] = useState<readonly number[]>([]);
  // The choice the host just added takes the focus; the ones the card opened with do not.
  const [added, setAdded] = useState<number | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const remove = (index: number) => {
    setLeft(left.flatMap((i) => (i === index ? [] : [i > index ? i - 1 : i])));
    setAdded(null);
    onChange(removeWrongChoice(question, index));
    // The × is gone, and with all three the Add button is not there yet.
    (addRef.current ?? listRef.current?.querySelector('input'))?.focus();
  };

  return (
    <fieldset aria-describedby={`${id}-wrong-hint`} className="flex min-w-0 flex-col gap-2">
      <legend className={FIELD_LABEL}>Wrong choices (optional)</legend>
      <p id={`${id}-wrong-hint`} className={LABEL}>
        Up to {WRONG_CHOICES_MAX}. The Screen mixes them with the answer when Multiple choice is on.
      </p>
      {choices.length > 0 && (
        <div ref={listRef} className="grid gap-2 md:gap-4 lg:grid-cols-3">
          {choices.map((choice, index) => {
            const inputId = `${id}-wrong-${index}`;
            const found = errors[`wrongChoice${index}`];
            const error = found === WRONG_CHOICE_BLANK && !left.includes(index) ? undefined : found;
            return (
              <div key={index} className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-1">
                  <input
                    id={inputId}
                    aria-label={`Wrong choice ${index + 1}`}
                    value={choice}
                    maxLength={CHOICE_TEXT_MAX}
                    autoFocus={added === index}
                    onChange={(event) =>
                      onChange(setWrongChoice(question, index, event.target.value))
                    }
                    onBlur={() => !left.includes(index) && setLeft([...left, index])}
                    aria-invalid={error !== undefined}
                    aria-describedby={error ? `${inputId}-error` : undefined}
                    className={`${FIELD} min-w-0 flex-1`}
                  />
                  <button
                    type="button"
                    aria-label={`Remove wrong choice ${index + 1}`}
                    onClick={() => remove(index)}
                    className={`${BUTTON_ICON} shrink-0`}
                  >
                    <Icon name="x" className="size-5" />
                  </button>
                </div>
                {error && (
                  <p id={`${inputId}-error`} className="text-stop">
                    {error}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      {canAddWrongChoice(question) && (
        <button
          ref={addRef}
          type="button"
          onClick={() => {
            setAdded(choices.length);
            onChange(addWrongChoice(question));
          }}
          className={`${BUTTON_SMALL} self-start`}
        >
          Add wrong choice
        </button>
      )}
    </fieldset>
  );
}
