import { useState } from 'react';
import { DIFFICULTY_LABELS } from '../lib/setLabels.js';
import { useNextLevel } from '../lib/useNextLevel.js';

interface NextLevelProps {
  view: Parameters<typeof useNextLevel>[0];
  hostToken: string;
  onNotice: (message: string) => void;
  /** `card` on the remote's Game over; `bar` in a hosting Screen's one-row bar. */
  layout: 'card' | 'bar';
  buttonClassName: string;
  disabled?: boolean;
}

/**
 * Easy, Medium and Hard of the category just played (F198), the finished one in the chosen blue. A
 * tap loads that level with the scores kept; the finished one asks first. Nothing shows for a set
 * that is not a built-in category.
 */
export function NextLevel({
  view,
  hostToken,
  onNotice,
  layout,
  buttonClassName,
  disabled = false,
}: NextLevelProps) {
  const next = useNextLevel(view, hostToken, onNotice);
  const [asking, setAsking] = useState(false);
  if (!next) return null;

  const off = disabled || next.starting;
  const again = next.levels.find(({ level }) => level === next.finished)!;
  const bar = layout === 'bar';
  const buttons = asking ? (
    <>
      <button
        type="button"
        // Focus stays on the question when the levels give way to it.
        autoFocus
        onClick={() => {
          setAsking(false);
          next.start(again.set);
        }}
        disabled={off}
        className={buttonClassName}
      >
        Replay {DIFFICULTY_LABELS[next.finished]}
      </button>
      <button type="button" onClick={() => setAsking(false)} className={buttonClassName}>
        Cancel
      </button>
    </>
  ) : (
    next.levels.map(({ level, set }) => {
      const finished = level === next.finished;
      return (
        <button
          key={level}
          type="button"
          onClick={() => (finished ? setAsking(true) : next.start(set))}
          disabled={off}
          aria-label={finished ? `${DIFFICULTY_LABELS[level]}, just played` : undefined}
          className={`${buttonClassName} ${finished ? 'not-disabled:border-accent-2! not-disabled:bg-accent-2! not-disabled:text-accent-2-ink!' : ''}`}
        >
          {DIFFICULTY_LABELS[level]}
        </button>
      );
    })
  );

  if (bar) {
    return (
      <span
        role="group"
        aria-label={`Play ${next.category} again, scores kept`}
        className="flex min-w-0 items-center gap-[min(0.8vw,1.43vh)]"
      >
        <span aria-hidden="true" className="max-w-[14vw] truncate font-sans font-semibold">
          {next.category}
        </span>
        {buttons}
      </span>
    );
  }
  return (
    <div role="group" aria-labelledby="next-level-heading" className="flex flex-col gap-2">
      <p className="flex flex-col">
        <span id="next-level-heading" className="font-sans text-lg leading-tight font-semibold">
          {asking
            ? `Play ${DIFFICULTY_LABELS[next.finished]} again?`
            : `Play ${next.category} again`}
        </span>
        <span className="font-sans text-sm font-semibold text-muted">
          {asking ? 'The same questions. Scores stay.' : 'Pick a level. Scores stay.'}
        </span>
      </p>
      <div className="flex gap-2 pb-1 *:flex-1">{buttons}</div>
    </div>
  );
}
