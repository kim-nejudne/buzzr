import { useRef, useState } from 'react';

interface SetStripProps {
  title: string;
  category: string | null;
  /** The level's word in the device's language; null when the set has none. */
  level: string | null;
  className?: string;
}

/**
 * The strip at the very top of the player's phone and the remote: "Animals · Easy", or the set's
 * title when it has no category (F197). Always one line: a long name is cut, the level never is.
 * Holding a cut one, or reaching it with the keyboard, lays the whole text over the page, so
 * nothing moves.
 */
export function SetStrip({ title, category, level, className = '' }: SetStripProps) {
  const nameRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const name = category ?? title;
  const close = () => setOpen(false);
  function openIfCut() {
    const el = nameRef.current;
    if (el && el.scrollWidth > el.clientWidth) setOpen(true);
  }

  return (
    <div className={`relative shrink-0 bg-bg-deep ${className}`}>
      <button
        type="button"
        onPointerDown={openIfCut}
        onPointerUp={close}
        onPointerCancel={close}
        onPointerLeave={close}
        onFocus={(event) => event.currentTarget.matches(':focus-visible') && openIfCut()}
        onBlur={close}
        // A long press must not bring up the phone's own menu.
        onContextMenu={(event) => event.preventDefault()}
        className="flex h-7 w-full touch-none items-center justify-center px-4 font-sans text-sm font-semibold whitespace-nowrap text-ink select-none hover:hover-tint [-webkit-touch-callout:none] focus-visible:outline-offset-[-3px] short:h-6"
      >
        <span ref={nameRef} className="truncate">
          {name}
        </span>
        {level && (
          <span className="shrink-0 whitespace-pre">
            {' · '}
            <span className="font-extrabold text-accent">{level}</span>
          </span>
        )}
      </button>
      {open && (
        // The button already holds the whole text for a screen reader.
        <p
          aria-hidden="true"
          data-strip-full
          className="pointer-events-none absolute inset-x-0 top-0 z-50 border-b-2 border-accent bg-bg-deep px-4 py-2 text-center font-sans text-lg leading-snug font-semibold [overflow-wrap:anywhere] text-ink"
        >
          {name}
          {level && <span className="font-extrabold text-accent"> · {level}</span>}
        </p>
      )}
    </div>
  );
}
