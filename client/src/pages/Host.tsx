import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  GAME_ENDED_ERROR,
  INVALID_HOST_TOKEN_ERROR,
  ROOM_NOT_FOUND_ERROR,
} from '../../../shared/constants.js';
import type { HostView } from '../../../shared/types.js';
import { ChoiceLetter, ChoiceList } from '../components/ChoiceList.js';
import { ColourDot } from '../components/ColourDot.js';
import { HostBoard } from '../components/HostBoard.js';
import { ConnectionDot } from '../components/ConnectionDot.js';
import { HostPinEntry } from '../components/HostPinEntry.js';
import { HostPlayers } from '../components/HostPlayers.js';
import { HostSettings } from '../components/HostSettings.js';
import { NewGamePicker } from '../components/NewGamePicker.js';
import { NextLevel } from '../components/NextLevel.js';
import { PairHostPhone } from '../components/PairHostPhone.js';
import { AlsoBuzzed, PrimaryAction } from '../components/PrimaryAction.js';
import { ReadAloudJoin, ReadAloudQuestion } from '../components/ReadAloud.js';
import { SecondaryActions } from '../components/SecondaryActions.js';
import { SetStrip } from '../components/SetStrip.js';
import { ShareResults } from '../components/ShareResults.js';
import { Toast, useToast } from '../components/Toast.js';
import { TypedMarking } from '../components/TypedMarking.js';
import { imageUrl } from '../lib/api.js';
import { questionHeading, tileOf } from '../lib/boardCursor.js';
import {
  loadReadAloud,
  loadReadAloudHintSeen,
  readAloudRequested,
  saveReadAloud,
  saveReadAloudHintSeen,
  withoutReadAloud,
} from '../lib/hostLayout.js';
import { clearHostToken, loadHostToken, saveHostToken, tokenFromHash } from '../lib/hostTokens.js';
import { primaryFor } from '../lib/hostControls.js';
import { isCompleteRoomCode } from '../lib/roomCode.js';
import { useRoomStore } from '../lib/roomStore.js';
import { DIFFICULTY_LABELS } from '../lib/setLabels.js';
import { ordinal } from '../lib/results.js';
import { cardFromRoom } from '../lib/resultsCard.js';
import { createSocket, type GameSocket } from '../lib/socket.js';
import { BUTTON_OUTLINE, BUTTON_PRIMARY, BUTTON_SMALL, LABEL, LINK, PILL } from '../lib/ui.js';
import {
  useHostCommand,
  useSendHost,
  type HostCommand,
  type SendHost,
} from '../lib/useHostCommand.js';
import { usePreloadImage } from '../lib/usePreloadImage.js';
import { useDesktopLayout } from '../lib/useMediaQuery.js';
import { useRoomSocket, type JoinRoom } from '../lib/useRoomSocket.js';

interface HostProps {
  /** Tests pass a fake socket. */
  makeSocket?: () => GameSocket;
}

/** The host remote at `/host/:code`. Phone-first, and never shown on the Screen. */
export function Host({ makeSocket = createSocket }: HostProps) {
  const code = (useParams().code ?? '').toUpperCase();
  if (!isCompleteRoomCode(code)) return <HostMessage title="Room not found" />;
  return <HostRoom key={code} code={code} makeSocket={makeSocket} />;
}

function HostRoom({ code, makeSocket }: { code: string; makeSocket: () => GameSocket }) {
  const location = useLocation();
  const navigate = useNavigate();
  // A pairing link's token wins over a stored one: it is the newest grant for this device.
  const [hostToken, setHostToken] = useState(
    () => tokenFromHash(location.hash) ?? loadHostToken(code),
  );
  // A new pairing link opened in this tab changes only the hash, which doesn't remount the page.
  const [seenHash, setSeenHash] = useState(location.hash);
  if (location.hash !== seenHash) {
    setSeenHash(location.hash);
    const fromHash = tokenFromHash(location.hash);
    if (fromHash) setHostToken(fromHash);
  }

  // The token is in state now, so take it out of the address bar: it shouldn't linger in history or get shared.
  // `?read=1` goes too, once stored for this tab, so the layout toggle alone decides after a reload (F69).
  useEffect(() => {
    const readAloud = readAloudRequested(location.search);
    if (readAloud) saveReadAloud(code, true);
    if (!location.hash && !readAloud) return;
    void navigate(
      { pathname: location.pathname, search: withoutReadAloud(location.search) },
      { replace: true },
    );
  }, [code, location.hash, location.pathname, location.search, navigate]);

  // The token is stored only once the server accepts it, so a wrong link can't replace a good one.
  const onAccepted = useCallback((token: string) => saveHostToken(code, token), [code]);

  const onRejected = useCallback(
    (token: string) => {
      // A wrong or stale token (for example from an expired room with the same code) is dropped.
      // If it came from a link, any different stored token is still worth a try.
      if (loadHostToken(code) === token) clearHostToken(code);
      setHostToken(loadHostToken(code));
    },
    [code],
  );

  // Without a token this page never connects, so nothing secret can arrive. A PIN from the pairing
  // dialog gets one (F70); like a link's token, it is stored only once the server accepts the join.
  if (!hostToken) return <HostPinEntry code={code} onPaired={setHostToken} />;
  // Keyed by token: a different token needs a fresh socket and join.
  return (
    <HostConnected
      key={hostToken}
      code={code}
      hostToken={hostToken}
      makeSocket={makeSocket}
      onAccepted={onAccepted}
      onRejected={onRejected}
    />
  );
}

interface HostConnectedProps {
  code: string;
  hostToken: string;
  makeSocket: () => GameSocket;
  onAccepted: (hostToken: string) => void;
  onRejected: (hostToken: string) => void;
}

function HostConnected({
  code,
  hostToken,
  makeSocket,
  onAccepted,
  onRejected,
}: HostConnectedProps) {
  const join = useCallback<JoinRoom>(
    (socket, ack) => {
      socket.emit('host:join', { code, hostToken }, (res) => {
        if (res.ok) onAccepted(hostToken);
        else if (res.error === INVALID_HOST_TOKEN_ERROR) return onRejected(hostToken);
        // A host holds a token for this room, so the room existed: it has ended (server restart).
        else if (res.error === ROOM_NOT_FOUND_ERROR) {
          return ack({ ok: false, error: GAME_ENDED_ERROR });
        }
        ack(res);
      });
    },
    [code, hostToken, onAccepted, onRejected],
  );
  const socketRef = useRoomSocket(code, join, makeSocket);
  const send = useSendHost(socketRef);

  const view = useRoomStore((state) => state.view);
  const error = useRoomStore((state) => state.error);

  if (error) return <HostMessage title={error} />;
  if (view?.role !== 'host') return <HostMessage title="Connecting…" link={false} />;
  return <HostRemote view={view} hostToken={hostToken} send={send} />;
}

interface HostRemoteProps {
  view: HostView;
  hostToken: string;
  send: SendHost;
}

const TABS = ['Game', 'Players', 'Settings'] as const;

/** A dashboard pane that scrolls on its own (F99), with room for focus rings at its edges. */
const PANE = '-m-1 overflow-y-auto p-1 [scrollbar-color:var(--color-edge)_transparent]';
type Tab = (typeof TABS)[number];

function HostRemote({ view, hostToken, send }: HostRemoteProps) {
  const { toast, show } = useToast();
  const [tab, setTab] = useState<Tab>('Game');
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const command = useHostCommand(view, send, show);
  // Above the tabs: the picker stays open over the lobby while the new set's images upload.
  const [pickingNewGame, setPickingNewGame] = useState(false);
  const closeNewGame = useCallback(() => setPickingNewGame(false), []);
  // Read aloud: the layout for a game with no Screen (F69), kept for this tab.
  const [readAloudOn, setReadAloud] = useState(() => loadReadAloud(view.code));
  // Free play has nothing to read out (F187); the choice comes back with a question set.
  const readAloud = readAloudOn && !view.freePlay;
  const [hintSeen, setHintSeen] = useState(loadReadAloudHintSeen);
  const toggleReadAloud = () => {
    saveReadAloud(view.code, !readAloud);
    setReadAloud(!readAloud);
    saveReadAloudHintSeen();
    setHintSeen(true);
  };
  usePreloadImage(view.code, view.nextQuestion?.imageId);
  useVibrateOnTimeUp();
  // At `lg` the remote is a dashboard with no tabs: Game | Players and Settings (F99, HST-09).
  const desktop = useDesktopLayout();
  const game = desktop || tab === 'Game';
  // On the board the tiles are the action, so the bar steps aside for them.
  const hasPrimary = view.phase === 'FINAL' || view.phase === 'BUZZED' || !!primaryFor(view);

  const gameContent = (
    <>
      {view.phase === 'FINAL' ? (
        <GameOverCard view={view} hostToken={hostToken} onNotice={show} />
      ) : view.freePlay ? (
        view.phase === 'LOBBY' ? (
          <>
            <ReadAloudJoin code={view.code} screenAddress />
            {/* At `lg` the Players column is already beside it. */}
            {!desktop && <LobbyPlayers players={view.players} />}
          </>
        ) : (
          <RoundCard view={view} />
        )
      ) : !readAloud ? (
        <QuestionCard view={view} />
      ) : view.phase === 'LOBBY' ? (
        <ReadAloudJoin code={view.code} />
      ) : (
        <ReadAloudQuestion view={view} />
      )}
      {view.phase === 'BOARD' && view.board && <HostBoard board={view.board} command={command} />}
      {view.typed && view.phase !== 'FINAL' && (
        <TypedMarking
          typed={view.typed}
          phase={view.phase}
          command={command}
          showGroups={!readAloud || view.typed.closed || view.phase === 'REVEAL'}
        />
      )}
      {view.phase === 'BUZZED' && view.canJudge && <AlsoBuzzed view={view} />}
    </>
  );
  const primary = game && hasPrimary && (
    // The action that runs the game: stuck to the bottom of the Game tab in every phase (HST-01),
    // and in place in the Game column at `lg`, which is always in view (HST-09).
    <div
      role="region"
      aria-label="Primary action"
      className={
        desktop
          ? ''
          : // On the ground under a 2px rule, like the Screen's host bar (design.md Controls).
            'sticky bottom-0 z-20 -mx-4 mt-auto border-t-2 border-edge bg-bg px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]'
      }
    >
      {view.phase === 'FINAL' ? (
        <button
          type="button"
          onClick={() => setPickingNewGame(true)}
          className={`${BUTTON_PRIMARY} w-full`}
        >
          New game
        </button>
      ) : (
        <PrimaryAction view={view} command={command} bigWinner={readAloud} />
      )}
    </div>
  );
  const lobbyPairing = view.phase === 'LOBBY' && (
    <PairHostPhone
      code={view.code}
      hostToken={hostToken}
      className="w-full"
      look={BUTTON_SMALL}
      dialogClassName="text-lg"
      qrSize="min(70vw, 20rem)"
    />
  );

  return (
    <main
      className={`mx-auto flex min-h-dvh w-full flex-col px-4 ${desktop ? 'h-dvh max-w-6xl lg:px-8' : 'max-w-md md:max-w-2xl'}`}
    >
      {/* Stuck with the tabs under it, so the category stays in view on a long list (F197). */}
      <SetStrip
        title={view.title}
        category={view.category}
        level={view.difficulty && DIFFICULTY_LABELS[view.difficulty]}
        className="sticky top-0 z-30 -mx-4 lg:-mx-8"
      />
      {/* One line, so the tabs and the action bar leave the most room to the content (HST-02). */}
      <header className="flex items-center gap-2 pt-3 pb-2">
        {/* HOST in amber Antonio over the room line (design.md Rules, display lines). */}
        <div className="flex min-w-0 flex-col">
          <h1 className="text-[28px] leading-none text-accent uppercase">
            Host
            <span className={desktop ? '' : 'sr-only'}> controls</span>
          </h1>
          <p className="flex min-w-0 items-center gap-1.5 font-sans text-sm font-semibold text-muted">
            <ConnectionDot />
            <span className="shrink-0 text-ink">{view.code}</span>
            <span className="truncate">
              · {view.players.length} {view.players.length === 1 ? 'player' : 'players'}
            </span>
          </p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {view.question && view.phase !== 'FINAL' && <QuestionPill view={view} />}
          {!view.freePlay && (
            <button
              type="button"
              aria-pressed={readAloud}
              aria-describedby="read-aloud-hint"
              onClick={toggleReadAloud}
              // The secondary at Size s; on, it is the chosen blue (design.md Controls, Chosen).
              className={`${BUTTON_SMALL} min-h-11 px-3 whitespace-nowrap max-[359px]:text-base`}
            >
              Read aloud
            </button>
          )}
        </div>
      </header>
      {/* Shown until the host first tries the toggle, then kept for screen readers only (HST-08). */}
      {!view.freePlay && (
        <p
          id="read-aloud-hint"
          className={
            hintSeen ? 'sr-only' : 'pb-2 text-right font-sans text-sm font-semibold text-muted'
          }
        >
          Read aloud: big question text, answer covered.
        </p>
      )}
      {desktop ? (
        // Two columns that each scroll on their own, so the page never does: the host can judge,
        // adjust a score and change a setting with everything in view (HST-09).
        <div className="grid min-h-0 flex-1 grid-cols-5 gap-6 pt-2">
          <section
            aria-labelledby="game-heading"
            className={`col-span-3 flex min-h-0 flex-col gap-5 pb-6 ${PANE}`}
          >
            <h2 id="game-heading" className="text-[28px] leading-none text-ink uppercase">
              Game
            </h2>
            {gameContent}
            {primary}
            <SecondaryActions view={view} command={command} />
            {lobbyPairing}
          </section>
          {/* Players and Settings share the column, each scrolling in its own pane, so the
              Settings toggle stays in view under a long list. */}
          <div className="col-span-2 flex min-h-0 flex-col gap-5 pb-6">
            <div className={`min-h-0 shrink ${PANE}`}>
              <HostPlayers view={view} command={command} />
            </div>
            <SettingsDisclosure view={view} command={command} />
          </div>
        </div>
      ) : (
        <>
          {/* Stuck under the category strip, on a solid fill, so the tabs stay in reach on a long list (HST-02). */}
          <div className="sticky top-7 z-20 -mx-4 bg-bg px-4 py-2 short:top-6">
            <div
              role="tablist"
              aria-label="Remote"
              onKeyDown={(event) => {
                const next = tabForKey(tab, event.key);
                if (!next) return;
                event.preventDefault();
                setTab(next);
                tabRefs.current[next]?.focus();
              }}
              // Tabs on a 4px rule, the open one amber on the well with its amber bar (design.md, Tab).
              className="grid grid-cols-3 border-b-4 border-edge"
            >
              {TABS.map((name) => (
                <button
                  key={name}
                  ref={(button) => {
                    tabRefs.current[name] = button;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${name}`}
                  aria-selected={tab === name}
                  tabIndex={tab === name ? 0 : -1}
                  aria-controls={`panel-${name}`}
                  onClick={() => setTab(name)}
                  className={`min-h-11 px-1 py-2 font-sans text-base font-bold whitespace-nowrap hover:bg-surface max-[359px]:text-sm ${tab === name ? 'bg-surface text-accent underline decoration-accent decoration-3 underline-offset-8' : 'text-muted hover:text-ink'}`}
                >
                  {name === 'Players' ? `Players (${view.players.length})` : name}
                </button>
              ))}
            </div>
          </div>
          <div
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            className="flex flex-col gap-5 pt-3 pb-5"
          >
            {game && (
              <>
                {gameContent}
                <SecondaryActions view={view} command={command} />
                {lobbyPairing}
              </>
            )}
            {tab === 'Players' && <HostPlayers view={view} command={command} />}
            {tab === 'Settings' && (
              // From `md` the rows sit two to a line (HST-10).
              <div className="@container/settings">
                <HostSettings view={view} command={command} />
              </div>
            )}
          </div>
          {primary}
        </>
      )}
      {pickingNewGame && (
        <NewGamePicker
          code={view.code}
          hostToken={hostToken}
          phase={view.phase}
          onClose={closeNewGame}
          onNotice={show}
          preview
          builder
        />
      )}
      <Toast toast={toast} />
    </main>
  );
}

/**
 * The dashboard's Settings, under Players (HST-09): a disclosure, open by default in the lobby and
 * closed by default once the game has started, until the host opens or closes it.
 */
function SettingsDisclosure({ view, command }: { view: HostView; command: HostCommand }) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? view.phase === 'LOBBY';
  return (
    <div className={`flex min-h-0 flex-col gap-3 ${open ? 'shrink' : 'shrink-0'}`}>
      <h2 className="text-[28px] leading-none text-ink uppercase">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="settings-panel"
          onClick={() => setChosen(!open)}
          className="flex min-h-11 w-full items-center gap-2 border-t-2 border-edge px-1 pt-2 text-left uppercase hover:text-accent"
        >
          Settings
          {/* Antonio has no ▾, so it is set in Sofia Sans (`12` § Open 2). */}
          <span
            aria-hidden
            className={`font-sans text-base transition motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          >
            ▾
          </span>
        </button>
      </h2>
      {open && (
        <div id="settings-panel" className={`@container/settings min-h-0 ${PANE}`}>
          <HostSettings view={view} command={command} />
        </div>
      )}
    </div>
  );
}

/**
 * The WAI-ARIA tabs keys, with automatic activation (DECISIONS F40): ←/→ step and wrap, Home and
 * End jump to the ends. Null for any other key.
 */
function tabForKey(current: Tab, key: string): Tab | null {
  const i = TABS.indexOf(current);
  switch (key) {
    case 'ArrowRight':
      return TABS[(i + 1) % TABS.length]!;
    case 'ArrowLeft':
      return TABS[(i - 1 + TABS.length) % TABS.length]!;
    case 'Home':
      return TABS[0];
    case 'End':
      return TABS[TABS.length - 1]!;
    default:
      return null;
  }
}

/** How the host's phone buzzes when the answer time runs out: two pulses. */
const TIME_UP_VIBRATION = [200, 100, 200];

/**
 * Vibrates the remote on each `fx timeUp` (UI spec, Host remote). Only events after mount count,
 * so reconnecting or reopening the page never replays one. Where vibration is missing, nothing.
 */
function useVibrateOnTimeUp(): void {
  const event = useRoomStore((state) => state.fx);
  const handledSeq = useRef(event?.seq ?? 0);
  useEffect(() => {
    if (!event || event.seq <= handledSeq.current) return;
    handledSeq.current = event.seq;
    if (event.fx.kind === 'timeUp' && 'vibrate' in navigator) navigator.vibrate(TIME_UP_VIBRATION);
  }, [event]);
}

/** "Q3/10" in the header, or on a board set the tile's points: "200" (F90). */
function QuestionPill({ view }: { view: HostView }) {
  const tile = tileOf(view.board, view.questionIndex);
  // A round pill on a rule edge with the figure in amber Sofia Sans 800: under 40px, so not DotGothic.
  const pill =
    'rounded-pill px-3 py-1.5 font-sans text-base leading-none font-extrabold text-accent tabular-nums inset-ring-2 inset-ring-edge';
  if (tile) {
    return (
      <p aria-label={`${tile.title} for ${tile.points}`} className={pill}>
        {tile.points}
      </p>
    );
  }
  return (
    <p aria-label={`Question ${view.questionIndex + 1} of ${view.questionCount}`} className={pill}>
      Q{view.questionIndex + 1}
      <span className="text-ink-2">/{view.questionCount}</span>
    </p>
  );
}

/**
 * The top of the remote: question number, text, the answer and notes box, and the image thumbnail
 * (UI spec, Host remote).
 */
function QuestionCard({ view }: { view: HostView }) {
  // In the lobby there is no current question yet, so show the first one the host will read out.
  const question = view.question ?? view.nextQuestion;
  const label = view.question
    ? questionHeading(view.board, view.questionIndex, view.questionCount)
    : `Up first: question 1 of ${view.questionCount}`;

  if (!question) return null;
  return (
    // The well on a rule edge, the answer in a shade box inside it (design.md, `host.png`).
    <section
      aria-label="Question"
      className="flex flex-col gap-3 rounded-card border-2 border-edge bg-surface p-3"
    >
      <p className={`flex justify-between gap-2 ${LABEL}`}>
        <span>{label}</span>
        <span className="shrink-0 font-bold whitespace-nowrap text-accent">
          {question.points} pts
        </span>
      </p>
      {/* From `lg`, larger type with the image beside the text (HST-09). */}
      {(question.text || question.imageId) && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-5">
          {question.text && (
            <p className="text-lg font-bold lg:flex-1 lg:text-2xl">{question.text}</p>
          )}
          {question.imageId && (
            <img
              src={imageUrl(view.code, question.imageId)}
              alt={question.text ? 'Question image' : 'Picture question'}
              className={`max-h-48 self-center object-contain ${question.text ? 'lg:max-h-56 lg:max-w-[45%] lg:self-start' : 'lg:max-h-72'}`}
            />
          )}
        </div>
      )}
      <div aria-label="Answer" className="bg-shade px-3 py-2.5">
        <p className="flex flex-col">
          <span className={LABEL}>Answer</span>
          <span className="min-w-0 font-display text-[28px] leading-tight break-words text-accent uppercase lg:text-4xl">
            {view.choices && <ChoiceLetter index={view.choices.correct} className="mr-2" />}
            {question.answer}
          </span>
        </p>
        {question.hostNotes && <p className="mt-1.5 text-muted">{question.hostNotes}</p>}
      </div>
      {/* Under the answer: the judging card covers the foot of a small phone. */}
      {view.choices && <ChoiceList choices={view.choices} showCorrect />}
    </section>
  );
}

/** Free play's lobby on a phone: who has joined, under the QR they scan (F187). */
function LobbyPlayers({ players }: { players: HostView['players'] }) {
  return (
    <section aria-label="Joined players" className="flex flex-col gap-2">
      <h2 className={LABEL}>Players ({players.length})</h2>
      {players.length === 0 ? (
        <p className="text-muted">No one has joined yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {players.map((player) => (
            <li
              key={player.id}
              className={`${PILL} flex min-w-0 items-center gap-2 px-3 py-1.5 font-semibold ${player.connected ? '' : 'opacity-40'}`}
            >
              <ColourDot color={player.color} className="size-3 ring-2 ring-ink" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{player.name}</span>
              {!player.connected && <span className="sr-only">offline</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Free play, in place of the question card: the round, what it is worth and where it stands (F187). */
function RoundCard({ view }: { view: HostView }) {
  const points = view.settings.freePlayPoints;
  return (
    // The well on a rule edge, as the question card.
    <section
      aria-label="Round"
      className="flex flex-col gap-2 rounded-card border-2 border-edge bg-surface p-3"
    >
      <div className="flex items-baseline justify-between gap-3">
        {/* The word in Antonio, the figure in DotGothic at 40px and up (design.md Rules). */}
        <h2 className="text-[44px] leading-none text-ink uppercase">
          Round{' '}
          <span className="font-outlier text-[48px] text-accent">{view.questionIndex + 1}</span>
        </h2>
        <span className="shrink-0 font-bold whitespace-nowrap text-accent">
          {points} {points === 1 ? 'pt' : 'pts'}
        </span>
      </div>
      <p className="text-lg font-semibold text-muted">{roundStatus(view)}</p>
    </section>
  );
}

function roundStatus({ phase, players, scorerId }: HostView): string {
  if (phase === 'OPEN' || phase === 'COLLECTING') return 'Buzzers are open.';
  if (phase !== 'REVEAL') return 'Buzzers are locked.';
  const scorer = players.find((p) => p.id === scorerId);
  return `Round over. ${scorer ? scorer.name : 'Nobody'} scored.`;
}

/**
 * The Game tab in FINAL: "Game over" and the final ranking, with **New game** (DECISIONS F50). The view
 * lists players in join order with each one's rank, so this orders by rank; tied players share it
 * and keep join order. After a built-in category its levels come first, in reach without a scroll
 * (F198). From game 2, a pill gives the game's number (F77). **Share
 * results** shares the results card (F78). **New game** sits in the action bar below (F98).
 */
function GameOverCard({
  view,
  hostToken,
  onNotice,
}: {
  view: HostView;
  hostToken: string;
  onNotice: (message: string) => void;
}) {
  const ranked = [...view.players].sort((a, b) => a.rank - b.rank);
  return (
    <section aria-labelledby="game-over-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="game-over-heading" className="text-[44px] leading-none text-accent uppercase">
          Game over
        </h2>
        {view.gameNumber > 1 && (
          <p className="shrink-0 rounded-pill px-3 py-1 font-sans text-sm font-semibold inset-ring-2 inset-ring-edge">
            Game {view.gameNumber}
          </p>
        )}
      </div>
      <NextLevel
        view={view}
        hostToken={hostToken}
        onNotice={onNotice}
        layout="card"
        buttonClassName={BUTTON_SMALL}
      />
      {ranked.length === 0 ? (
        <p className="text-muted">No players</p>
      ) : (
        <RankRows rows={ranked.map((p) => ({ ...p, points: p.score }))} />
      )}
      <ShareResults
        card={() => cardFromRoom(view, new Date())}
        mode="share"
        className={BUTTON_OUTLINE}
      />
    </section>
  );
}

/** Ranked rows of place, colour, name and points, the leaders amber as on the Screen's scoreboard (design.md, F179), with the word "1st". */
function RankRows({
  rows,
}: {
  rows: { id: string; name: string; color: string; rank: number; points: number }[];
}) {
  return (
    // A ruled table under a 2px rule, a hairline under each row; the leaders amber with ground type.
    <ol className="flex flex-col border-t-2 border-edge">
      {rows.map((row) => (
        <li
          key={row.id}
          className={`flex items-baseline gap-3 border-b border-edge px-3.5 py-2.5 text-lg ${
            row.rank === 1 ? 'bg-accent text-accent-ink' : ''
          }`}
        >
          <span
            className={`w-14 shrink-0 font-sans font-extrabold tabular-nums ${row.rank === 1 ? '' : 'text-muted'}`}
          >
            {ordinal(row.rank)}
          </span>
          <ColourDot
            color={row.color}
            className={`size-4 self-center ring-2 ${row.rank === 1 ? 'ring-accent-ink' : 'ring-ink'}`}
          />
          <span className="min-w-0 flex-1 truncate font-semibold">{row.name}</span>
          {/* Under 40px, so Sofia Sans 800 rather than DotGothic (design.md Rules). */}
          <span
            className={`font-sans text-xl font-extrabold tabular-nums ${row.rank === 1 ? '' : 'text-accent'}`}
          >
            {row.points}
          </span>
        </li>
      ))}
    </ol>
  );
}

function HostMessage({
  title,
  detail,
  link = true,
}: {
  title: string;
  detail?: string;
  link?: boolean;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-4xl uppercase">{title}</h1>
      {detail && <p className="text-lg text-muted">{detail}</p>}
      {link && (
        <Link to="/" className={`${LINK} text-lg`}>
          Back to start
        </Link>
      )}
    </main>
  );
}
