import type { ReactNode } from 'react';
import {
  ANSWER_SECONDS_CHOICES,
  BUZZ_SECONDS_CHOICES,
  COPY_LANGUAGES,
  FALSE_START_MS_CHOICES,
  FREE_PLAY_POINTS_CHOICES,
  SCOREBOARD_EVERY_MAX,
  TEAM_COUNT_CHOICES,
} from '../../../shared/constants.js';
import type { CopyLanguage, HostView, RoomSettings, ScreenView } from '../../../shared/types.js';
import { FIELD_LABEL } from '../lib/ui.js';
import type { HostCommand } from '../lib/useHostCommand.js';

interface HostSettingsProps {
  /** The remote's view, or the lobby of a Screen that holds the hostToken (F37). */
  view: HostView | ScreenView;
  command: HostCommand;
  /** Tighter rows for the Screen lobby, where every row and Start game must fit at 1280×720 (F38). */
  compact?: boolean;
  /** On a Screen too small for the standings rail: the setting says so, even in compact rows (SCR-15). */
  standingsHidden?: boolean;
}

/** Row sizes: the remote's thumb-sized rows, or the Screen lobby's tighter ones. */
const SIZES = {
  regular: {
    // Two rows to a line where the remote gives them room: the tablet's column (HST-10).
    section: '@xl/settings:grid @xl/settings:grid-cols-2 @xl/settings:gap-x-6',
    // Rows on the ground, split by hairlines, as on the Screen lobby: no tile per setting (M31).
    box: 'border-b border-edge last:border-b-0',
    // Stacked (`host.png`): the label and its detail over a full-width "− value +", or over the
    // choice buttons sharing the width, so the label keeps the whole line (HST-05).
    row: 'flex-col items-stretch gap-3 px-1 py-4',
    text: '',
    // A switch row stays on one line, the switch beside the text: its track leaves the label room.
    switchRow: 'gap-3 px-1 py-4',
    controls: 'w-full justify-between gap-3',
    label: 'text-lg',
    detail: 'text-sm',
    stepper: 'size-12 text-2xl',
    value: 'flex-1 text-lg',
    preset: 'h-12 flex-1 px-3 text-xl',
    track: 'h-8 w-14',
    knob: 'size-6',
  },
  compact: {
    section: '',
    // Rows on the paper, split by hairlines: no tile per setting (M31).
    box: 'border-b border-edge last:border-b-0',
    row: 'items-center gap-2 px-3 py-0.5',
    text: 'flex-1',
    controls: 'gap-2',
    switchRow: 'gap-2 px-3 py-0.5',
    label: 'text-base',
    // One line per row, and steppers and presets a little shorter than 2rem, so the presets, all
    // nine rows and Start game fit at 1280×720 with no scroll (F65, F73, F83, F91).
    detail: 'sr-only',
    stepper: 'size-7 text-lg',
    value: 'min-w-12',
    preset: 'h-7 px-2 text-base',
    track: 'h-6 w-11',
    knob: 'size-4',
  },
};

type Sizes = (typeof SIZES)['regular'];

type Preset = Pick<
  RoomSettings,
  'autoOpenBuzzers' | 'wrongPenalty' | 'answerSeconds' | 'buzzSeconds' | 'falseStartMs'
>;

/**
 * Shortcuts that each send one `host:settings` (F73). Both set the same keys, so switching between
 * them leaves nothing behind; Competitive turns auto-open off because a false start needs a locked
 * question. Scoreboard and standings are left as the host set them.
 */
const PRESETS: readonly { name: string; settings: Preset }[] = [
  {
    name: 'Party',
    settings: {
      autoOpenBuzzers: true,
      wrongPenalty: false,
      answerSeconds: 0,
      buzzSeconds: 0,
      falseStartMs: 0,
    },
  },
  {
    name: 'Competitive',
    settings: {
      autoOpenBuzzers: false,
      wrongPenalty: true,
      answerSeconds: 5,
      buzzSeconds: 10,
      falseStartMs: 500,
    },
  },
];

/** True while every key the preset sets has the preset's value. */
function matches(settings: RoomSettings, preset: Preset) {
  return (Object.keys(preset) as (keyof Preset)[]).every((key) => settings[key] === preset[key]);
}

/** The language choices' names, each in its own language (F91). */
const LANGUAGE_NAMES: Record<CopyLanguage, string> = { en: 'English', taglish: 'Taglish' };

// Secondary controls (design.md Controls): a 2px amber outline with amber type, with no key edge,
// so a compact row stays one line. The steppers' − and + are Sofia Sans; the presets and languages
// Antonio capitals. The chosen preset or language is the blue Chosen with ground type
// (`aria-pressed`), at full strength: chosen is not unavailable (F156).
const stepper = `rounded-control border-2 border-accent font-sans font-semibold text-accent not-disabled:hover:hover-tint not-disabled:active:bg-bg-deep disabled:border-edge disabled:text-muted`;
const presetButton = `rounded-control border-2 border-accent font-display text-accent uppercase not-disabled:hover:hover-tint not-disabled:active:translate-y-px aria-pressed:border-accent-2 aria-pressed:bg-accent-2 aria-pressed:text-accent-2-ink disabled:not-aria-pressed:opacity-40`;
/** A setting's value: amber Sofia Sans 800, since it is under 40px (design.md Rules, figures). */
const VALUE = 'text-center font-sans font-extrabold text-accent tabular-nums';

/**
 * The remote's Settings tab (UI spec, Host remote), also shown in a hosting Screen's lobby. Each
 * control sends only the key it changes; the values shown are always the room's, from the latest
 * snapshot. Free play adds Points per round, and its details speak of rounds (F187).
 */
export function HostSettings({
  view,
  command,
  compact = false,
  standingsHidden = false,
}: HostSettingsProps) {
  const { busy, run } = command;
  const size = compact ? SIZES.compact : SIZES.regular;
  const { settings, freePlay } = view;
  const change = (patch: Partial<RoomSettings>) => run('host:settings', patch);
  const every = settings.scoreboardEvery;

  return (
    <section aria-label="Settings" className={`flex flex-col ${size.section}`}>
      <Row
        id="presets-label"
        label="Presets"
        detail="Set several switches at once."
        size={size}
        group
      >
        {PRESETS.map((preset) => {
          const active = matches(settings, preset.settings);
          return (
            <button
              key={preset.name}
              type="button"
              aria-pressed={active}
              onClick={() => change(preset.settings)}
              disabled={busy}
              className={`${presetButton} ${size.preset}`}
            >
              {preset.name}
            </button>
          );
        })}
      </Row>
      {freePlay && (
        <ChoiceStepper
          id="round-points-label"
          label="Points per round"
          detail="What Correct gives."
          noun="points per round"
          less="Fewer points per round"
          choices={FREE_PLAY_POINTS_CHOICES}
          value={settings.freePlayPoints}
          disabled={busy}
          onChange={(freePlayPoints) => change({ freePlayPoints })}
          size={size}
          format={String}
        />
      )}
      <Switch
        label="Wrong-answer penalty"
        detail={`A wrong answer loses the ${freePlay ? 'round' : 'question'}'s points.`}
        checked={settings.wrongPenalty}
        disabled={busy}
        onChange={(wrongPenalty) => change({ wrongPenalty })}
        size={size}
      />
      <Switch
        label="Auto-open buzzers"
        detail={
          freePlay
            ? 'Open round 1 at the start, and the next round after each buzz.'
            : 'Open the buzzers as soon as a question appears.'
        }
        checked={settings.autoOpenBuzzers}
        disabled={busy}
        onChange={(autoOpenBuzzers) => change({ autoOpenBuzzers })}
        size={size}
      />
      {/* Free play has no questions, so no choices. */}
      {!freePlay && (
        <Switch
          label="Multiple choice"
          detail="Show the choices on the Screen from the next question. Players still buzz."
          checked={settings.multipleChoice}
          disabled={busy}
          onChange={(multipleChoice) => change({ multipleChoice })}
          size={size}
        />
      )}
      <ChoiceStepper
        id="answer-time-label"
        label="Answer time"
        detail="Seconds the first buzzer has to answer."
        noun="answer time"
        choices={ANSWER_SECONDS_CHOICES}
        value={settings.answerSeconds}
        disabled={busy}
        onChange={(answerSeconds) => change({ answerSeconds })}
        size={size}
      />
      <ChoiceStepper
        id="buzz-time-label"
        label="Buzz time"
        detail={`Seconds to buzz in before the ${freePlay ? 'round ends' : 'answer is revealed'}.`}
        noun="buzz time"
        choices={BUZZ_SECONDS_CHOICES}
        value={settings.buzzSeconds}
        disabled={busy}
        onChange={(buzzSeconds) => change({ buzzSeconds })}
        size={size}
      />
      <ChoiceStepper
        id="false-start-label"
        label="False start"
        detail="A press before the buzzers open waits this long after they do."
        noun="false start wait"
        choices={FALSE_START_MS_CHOICES}
        value={settings.falseStartMs}
        disabled={busy}
        onChange={(falseStartMs) => change({ falseStartMs })}
        size={size}
        format={(ms) => `${ms / 1000} s`}
      />
      <Row
        id="scoreboard-every-label"
        label="Scoreboard every"
        detail={`Shown on the Screen after that many ${freePlay ? 'rounds' : 'questions'}.`}
        size={size}
      >
        <button
          type="button"
          aria-label={`Fewer ${freePlay ? 'rounds' : 'questions'} between scoreboards`}
          onClick={() => change({ scoreboardEvery: every - 1 })}
          disabled={busy || every <= 0}
          className={`${stepper} ${size.stepper}`}
        >
          −
        </button>
        <output aria-labelledby="scoreboard-every-label" className={`${size.value} ${VALUE}`}>
          {every === 0 ? 'Never' : every}
        </output>
        <button
          type="button"
          aria-label={`More ${freePlay ? 'rounds' : 'questions'} between scoreboards`}
          onClick={() => change({ scoreboardEvery: every + 1 })}
          disabled={busy || every >= SCOREBOARD_EVERY_MAX}
          className={`${stepper} ${size.stepper}`}
        >
          +
        </button>
      </Row>
      <Switch
        label="Standings on the Screen"
        detail={
          standingsHidden
            ? 'Shows when the Screen is wider'
            : `The top 5 beside each ${freePlay ? 'round' : 'question'}.`
        }
        checked={settings.showStandings}
        disabled={busy}
        onChange={(showStandings) => change({ showStandings })}
        // Compact rows hide their details; this one matters, since the switch would seem dead.
        size={standingsHidden ? { ...size, detail: 'block text-sm' } : size}
      />
      {/* Only in the lobby or between questions, where the server takes a new count (F83). */}
      <ChoiceStepper
        id="teams-label"
        label="Teams"
        detail={`A new count regroups everyone. Only in the lobby or between ${freePlay ? 'rounds' : 'questions'}.`}
        noun="teams"
        less="Fewer teams"
        choices={TEAM_COUNT_CHOICES}
        value={settings.teams}
        disabled={busy || !view.canChangeTeams}
        onChange={(teams) => change({ teams })}
        size={size}
        format={String}
      />
      {/* Any phase: the phones and the Screen switch on the next snapshot (F91). */}
      <Row
        id="language-label"
        label="Phone and Screen language"
        detail="What the players and the TV read."
        size={size}
        group
      >
        {COPY_LANGUAGES.map((copy) => {
          const active = settings.copy === copy;
          return (
            <button
              key={copy}
              type="button"
              aria-pressed={active}
              onClick={() => !active && change({ copy })}
              disabled={busy}
              className={`${presetButton} ${size.preset}`}
            >
              {LANGUAGE_NAMES[copy]}
            </button>
          );
        })}
      </Row>
    </section>
  );
}

interface ChoiceStepperProps<T extends number> {
  id: string;
  label: string;
  detail: string;
  /** Names the − and + buttons: "Less answer time", "More answer time". */
  noun: string;
  /** Names the − button instead, where "Less" reads wrong: "Fewer teams". */
  less?: string;
  /** The allowed values, shortest first; 0 shows as Off. */
  choices: readonly T[];
  value: T;
  disabled: boolean;
  onChange: (value: T) => void;
  size: Sizes;
  /** Shows a value other than 0; whole seconds unless given. */
  format?: (value: T) => string;
}

/**
 * A row that steps through a fixed list of values: the answer time, buzz time, false start and
 * team count.
 */
function ChoiceStepper<T extends number>({
  id,
  label,
  detail,
  noun,
  less = `Less ${noun}`,
  choices,
  value,
  disabled,
  onChange,
  size,
  format = (seconds) => `${seconds} s`,
}: ChoiceStepperProps<T>) {
  const step = choices.indexOf(value);
  const shorter = choices[step - 1];
  const longer = choices[step + 1];
  return (
    <Row id={id} label={label} detail={detail} size={size}>
      <button
        type="button"
        aria-label={less}
        onClick={() => shorter !== undefined && onChange(shorter)}
        disabled={disabled || shorter === undefined}
        className={`${stepper} ${size.stepper}`}
      >
        −
      </button>
      <output aria-labelledby={id} className={`${size.value} ${VALUE}`}>
        {value === 0 ? 'Off' : format(value)}
      </output>
      <button
        type="button"
        aria-label={`More ${noun}`}
        onClick={() => longer !== undefined && onChange(longer)}
        disabled={disabled || longer === undefined}
        className={`${stepper} ${size.stepper}`}
      >
        +
      </button>
    </Row>
  );
}

interface RowProps {
  id: string;
  label: string;
  detail: string;
  size: Sizes;
  /** Names the row a group by its label: a row of choice buttons. */
  group?: boolean;
  /** The row's controls, kept together on the right. */
  children: ReactNode;
}

/**
 * A settings row: the label and its detail, then the controls. The box is a size container, so a
 * regular row stacks its controls under the label when it is narrow, whatever the page width.
 */
function Row({ id, label, detail, size, group = false, children }: RowProps) {
  return (
    <div
      role={group ? 'group' : undefined}
      aria-labelledby={group ? id : undefined}
      className={`@container ${size.box}`}
    >
      <div className={`flex ${size.row}`}>
        <p className={size.text}>
          <span id={id} className={`block ${FIELD_LABEL} ${size.label}`}>
            {label}
          </span>
          <span className={`${size.detail} text-muted`}>{detail}</span>
        </p>
        <div className={`flex shrink-0 items-center ${size.controls}`}>{children}</div>
      </div>
    </div>
  );
}

interface SwitchProps {
  label: string;
  detail: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  size: Sizes;
}

function Switch({ label, detail, checked, disabled, onChange, size }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className={`flex items-center ${size.box} ${size.switchRow} text-left disabled:opacity-40 not-disabled:hover:hover-tint`}
    >
      <span className="flex-1">
        <span className={`block ${FIELD_LABEL} ${size.label}`}>{label}</span>
        <span className={`${size.detail} text-muted`}>{detail}</span>
      </span>
      <span
        aria-hidden
        // A round track and knob (design.md Shapes: switches are round). On, it is the blue answer
        // with a ground knob; off, well-2 with a muted 2px edge for 3:1 against the ground.
        className={`flex ${size.track} shrink-0 items-center rounded-pill border-2 px-0.5 ${
          checked
            ? 'justify-end border-accent-2 bg-accent-2'
            : 'justify-start border-muted bg-bg-deep'
        }`}
      >
        <span className={`${size.knob} rounded-full ${checked ? 'bg-accent-2-ink' : 'bg-muted'}`} />
      </span>
    </button>
  );
}
