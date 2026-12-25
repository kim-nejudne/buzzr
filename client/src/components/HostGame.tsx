import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { QuestionSet } from '../../../shared/types.js';
import { loadBuiltInLibrary, type BuiltInLibrary } from '../lib/builtInSets.js';
import { findPick, firstPick, pickerSections, ticketOf } from '../lib/categoryCards.js';
import { hostableRows } from '../lib/hostable.js';
import { hostFreePlay, hostSet } from '../lib/hostRoom.js';
import { setDetail } from '../lib/setLabels.js';
import { HEADING, LANDING_ACTION, LANDING_BUTTON_LINE } from '../lib/ui.js';
import { BuiltInSetsError } from './BuiltInSetsError.js';
import { CategoryPicker } from './CategoryPicker.js';
import { GameBuilder } from './GameBuilder.js';
import { RoomCreated } from './RoomCreated.js';
import { SetPicker } from './SetPicker.js';
import { SetPreview } from './SetPreview.js';

/** The first built-in pick after a Retry, for a browser with no sets of its own. */
function firstBuiltInPick(library: BuiltInLibrary): string | null {
  return firstPick(pickerSections([], library.sets, {}, (set) => `built-in:${set.id}`));
}

/** Brings a new error on screen: on a small phone it opens at the fold. Stable, so it runs once per error. */
function scrollToError(element: HTMLElement | null) {
  // jsdom has no scrollIntoView.
  element?.scrollIntoView?.({ block: 'nearest' });
}

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  // Free play's room is being created; the remote opens next (F188).
  | { kind: 'startingFreePlay' }
  // `builtIn` is null when the server's built-ins could not be fetched (DECISIONS F104).
  | {
      kind: 'picking';
      mine: QuestionSet[];
      builtIn: readonly QuestionSet[] | null;
      categoryEmoji: Readonly<Record<string, string>>;
      creating: boolean;
      retrying: boolean;
    }
  | { kind: 'created'; code: string };

/**
 * Host a game (Creating and joining a room, steps 1–2): pick one of this browser's saved sets or a
 * built-in one (DECISIONS F54), create the room, keep its hostToken on this device, then ask where the Screen is.
 * `onOpenChange` reports when the picker or the created room is showing, so the landing page can hide the Join card
 * (DECISIONS F58). Closed, it is the landing page's Host a game action, with `children` under it.
 *
 * **Free play** sits beside Host a game (F188). It has no set to pick, so one tap creates the room
 * and opens the remote, with no question about where the Screen is.
 */
export function HostGame({
  onOpenChange,
  children,
}: {
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const mounted = useRef(false);
  // The picked row's key (`hostableRows`): a My set and a built-in may share an id.
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<QuestionSet | null>(null);
  const [building, setBuilding] = useState(false);
  const open = status.kind === 'picking' || status.kind === 'created';
  const mine = status.kind === 'picking' ? status.mine : null;
  const builtInSets = status.kind === 'picking' ? status.builtIn : null;
  const categoryEmoji = status.kind === 'picking' ? status.categoryEmoji : null;
  const rows = useMemo(() => hostableRows(mine ?? [], builtInSets), [mine, builtInSets]);
  const sections = useMemo(
    () => pickerSections(mine ?? [], builtInSets, categoryEmoji ?? {}, rows.keyOf),
    [mine, builtInSets, categoryEmoji, rows],
  );

  // Before paint, so no frame shows the picker and the Join card together.
  useLayoutEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function startFreePlay() {
    setStatus({ kind: 'startingFreePlay' });
    setError(null);
    try {
      const code = await hostFreePlay();
      // On a slow connection the person may have joined a game meanwhile: leave them there.
      if (mounted.current) void navigate(`/host/${code}`);
    } catch (caught) {
      setError((caught as Error).message);
      setStatus({ kind: 'idle' });
    }
  }

  async function openPicker() {
    setStatus({ kind: 'loading' });
    setError(null);
    try {
      // Dexie loads only once a host opens the picker, not on every player's phone.
      const { listHostableSets } = await import('../lib/db.js');
      const { mine, builtIn, categoryEmoji } = await listHostableSets();
      const { keyOf } = hostableRows(mine, builtIn);
      setSelectedKey(firstPick(pickerSections(mine, builtIn, categoryEmoji, keyOf)));
      setBuilding(false);
      setStatus({
        kind: 'picking',
        mine,
        builtIn,
        categoryEmoji,
        creating: false,
        retrying: false,
      });
    } catch {
      setError('Could not load the saved sets in this browser.');
      setStatus({ kind: 'idle' });
    }
  }

  /** **Retry** after the built-ins failed to load: My sets stay listed meanwhile. */
  function retryBuiltIns() {
    const picking = (retrying: boolean, library?: BuiltInLibrary) =>
      setStatus((current) =>
        current.kind === 'picking'
          ? {
              ...current,
              retrying,
              builtIn: library?.sets ?? current.builtIn,
              categoryEmoji: library?.categoryEmoji ?? current.categoryEmoji,
            }
          : current,
      );
    picking(true);
    loadBuiltInLibrary().then(
      (library) => {
        picking(false, library);
        // A browser with no sets of its own now has something picked, as on opening.
        setSelectedKey((key) => key ?? firstBuiltInPick(library));
      },
      () => picking(false),
    );
  }

  async function create(picking: Extract<Status, { kind: 'picking' }>) {
    const set = rows.sets.find((s) => rows.keyOf(s) === selectedKey);
    if (!set) return;
    setStatus({ ...picking, creating: true });
    setError(null);
    try {
      setStatus({ kind: 'created', code: await hostSet(set) });
    } catch (caught) {
      setError((caught as Error).message);
      setStatus({ ...picking, creating: false });
    }
  }

  if (status.kind === 'created') {
    return (
      <div className="md:col-span-2">
        <RoomCreated code={status.code} />
      </div>
    );
  }

  if (status.kind !== 'picking') {
    const busy = status.kind !== 'idle';
    return (
      <section aria-labelledby="host-card-heading" className={LANDING_ACTION}>
        <h2 id="host-card-heading" className="sr-only">
          Host a game
        </h2>
        {/* The page's one sentence says this already; here it describes the button (F134). */}
        <p id="host-card-pitch" className="sr-only">
          Questions on the TV, buzzers on everyone&rsquo;s phone
        </p>
        <p id="free-play-pitch" className="sr-only">
          No question set: make up your own game and use the buzzers
        </p>
        {/* Landing's Host column (F175): the secondary, full width on a phone, with its link under it. */}
        <div className="flex flex-col items-start gap-3">
          {/* Side by side on a phone, so Free play adds no height to the first screen; stacked at one
              width in the narrow column beside the Join card (F188). */}
          <div className="grid w-full grid-cols-2 gap-x-3 gap-y-4 sm:w-fit lg:grid-cols-1 [@media(orientation:landscape)_and_(max-height:500px)]:grid-cols-1">
            <button
              type="button"
              onClick={() => void openPicker()}
              disabled={busy}
              aria-describedby="host-card-pitch"
              className={`${LANDING_BUTTON_LINE} w-full sm:w-auto`}
            >
              Host a game
            </button>
            <button
              type="button"
              onClick={() => void startFreePlay()}
              disabled={busy}
              aria-describedby="free-play-pitch"
              className={`${LANDING_BUTTON_LINE} w-full sm:w-auto`}
            >
              Free play
            </button>
          </div>
          {error && (
            <p ref={scrollToError} role="alert" className="text-lg font-semibold text-stop">
              {error}
            </p>
          )}
          {children}
        </div>
      </section>
    );
  }

  const { creating } = status;
  const { sets } = rows;
  const pick = findPick(sections, selectedKey);

  return (
    <section
      aria-labelledby="pick-heading"
      // Behind an open preview, nothing in the picker takes focus or clicks.
      inert={previewing !== null}
      // On the paper, not a tile: the picker's rows and tiles sit on it (F139).
      className="flex flex-col gap-4 p-6 md:col-span-2"
    >
      {building ? (
        <>
          <h2 id="pick-heading" className={HEADING}>
            Build a game
          </h2>
          <GameBuilder
            sources={sets}
            hostLabel="Host this game"
            hostingLabel="Creating room…"
            onHost={async ({ set, loadImage }) =>
              setStatus({ kind: 'created', code: await hostSet(set, loadImage) })
            }
            onSaved={(saved) => {
              // The saved game joins this browser's sets, first and picked, ready for Create room.
              setStatus({ ...status, mine: [saved, ...status.mine] });
              setSelectedKey(`mine:${saved.id}`);
              setBuilding(false);
            }}
            onBack={() => setBuilding(false)}
          />
        </>
      ) : (
        <SetPicker
          heading={
            <h2 id="pick-heading" className={HEADING}>
              Pick a question set
            </h2>
          }
          back={{ label: 'Back', onClick: () => setStatus({ kind: 'idle' }), disabled: creating }}
          browser={
            <CategoryPicker
              id="host"
              sections={sections}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
              detail={(set) => setDetail(set)}
              onBuild={() => {
                setBuilding(true);
                setError(null);
              }}
              buildDisabled={creating}
              builtInError={
                status.builtIn === null && (
                  <BuiltInSetsError onRetry={retryBuiltIns} retrying={status.retrying} />
                )
              }
            />
          }
          selected={pick && { set: pick.set, ticket: ticketOf(pick) }}
          onPreview={creating ? undefined : setPreviewing}
          message={
            error && (
              <p role="alert" className="text-center text-lg text-stop">
                {error}
              </p>
            )
          }
          action={{
            label: creating ? 'Creating room…' : 'Create room',
            onClick: () => void create(status),
            disabled: creating || pick === undefined,
          }}
        >
          {previewing && (
            <SetPreview
              set={previewing}
              // The set is the picked one, so the preview's next step is the picker's own.
              actionLabel="Create room"
              onAction={() => void create(status)}
              onClose={() => setPreviewing(null)}
            />
          )}
        </SetPicker>
      )}
    </section>
  );
}
