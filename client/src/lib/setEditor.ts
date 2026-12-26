// Pure edits and field checks for the set editor (Set editor `/sets/:setId`). Drafts may break these
// rules and are still saved (DECISIONS F02); the errors only tell the host what to fix.

import { nanoid } from 'nanoid';
import {
  ANSWER_MAX,
  CHOICE_TEXT_MAX,
  DEFAULT_POINTS,
  DEFAULT_SETTINGS,
  HOST_NOTES_MAX,
  MAX_QUESTIONS_PER_SET,
  POINTS_MAX,
  POINTS_MIN,
  QUESTION_TEXT_MAX,
  SET_TITLE_MAX,
  WRONG_CHOICES_MAX,
} from '../../../shared/constants.js';
import { normaliseAnswer } from '../../../shared/normaliseAnswer.js';
import type {
  ChoicesView,
  Difficulty,
  Question,
  QuestionMode,
  QuestionSet,
  ScreenView,
} from '../../../shared/types.js';

/** `wrongChoice0` to `wrongChoice2` are the wrong choices (F201). */
export type QuestionField = 'text' | 'answer' | 'hostNotes' | `wrongChoice${number}`;
export type QuestionErrors = Partial<Record<QuestionField, string>>;

export const QUESTION_CAP_MESSAGE = `A set holds up to ${MAX_QUESTIONS_PER_SET} questions.`;
export const POINTS_ERROR = `Points must be a whole number from ${POINTS_MIN} to ${POINTS_MAX}.`;

export const WRONG_CHOICE_BLANK = 'Write this choice, or remove it.';

export function newQuestion(id = nanoid()): Question {
  return { id, text: '', answer: '', points: DEFAULT_POINTS };
}

export function canAddQuestion(questions: readonly Question[]): boolean {
  return questions.length < MAX_QUESTIONS_PER_SET;
}

export function addQuestion(questions: readonly Question[], id = nanoid()): Question[] {
  return canAddQuestion(questions) ? [...questions, newQuestion(id)] : [...questions];
}

/** Moves the question at `index` one place up (-1) or down (+1); no change at either end. */
export function moveQuestion(questions: readonly Question[], index: number, delta: -1 | 1) {
  const target = index + delta;
  const next = [...questions];
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

/** Inserts a copy with a fresh id right after the original. Refused at the cap. */
export function duplicateQuestion(
  questions: readonly Question[],
  index: number,
  id = nanoid(),
): Question[] {
  const source = questions[index];
  const next = [...questions];
  if (!source || !canAddQuestion(questions)) return next;
  next.splice(index + 1, 0, { ...source, id });
  return next;
}

/** A drag drop: moves the question `activeId` to where `overId` is. Unknown ids change nothing. */
export function reorderQuestions(
  questions: readonly Question[],
  activeId: string,
  overId: string,
): Question[] {
  const from = questions.findIndex((q) => q.id === activeId);
  const to = questions.findIndex((q) => q.id === overId);
  const next = [...questions];
  if (from === -1 || to === -1 || from === to) return next;
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/**
 * **Preview**: the Screen's view of question `index` just after it is shown, with buzzers locked
 * and nobody in the room. It carries no answer or host notes, as the Screen gets none before reveal.
 * With `reveal`, it is the Screen's REVEAL view instead: the answer, still no notes, and no scorer.
 */
export function previewView(set: QuestionSet, index: number, reveal = false): ScreenView {
  const source = set.questions[index];
  return {
    role: 'screen',
    code: '',
    setId: set.id,
    title: set.title,
    freePlay: false,
    phase: reveal ? 'REVEAL' : 'QUESTION',
    questionIndex: index,
    questionCount: set.questions.length,
    openingCounter: 0,
    players: [],
    winnerId: null,
    alsoBuzzed: [],
    lockedOut: [],
    falseStarts: [],
    gameNumber: 1,
    teams: null,
    board: null,
    showScoreboard: false,
    settings: DEFAULT_SETTINGS,
    canJudge: false,
    canUndo: false,
    canChangeTeams: reveal,
    scorerId: null,
    answerTimer: null,
    buzzTimer: null,
    nextImageId: null,
    category: null,
    difficulty: null,
    hostDevices: 0,
    choices: source ? previewChoices(source, reveal) : null,
    // A typed question with nobody answering; no groups before the reveal (F87).
    typed:
      source?.mode === 'typed'
        ? {
            answered: 0,
            expected: 0,
            timer: null,
            closed: false,
            ...(reveal && { groups: [] }),
          }
        : null,
    question: source
      ? {
          id: source.id,
          text: source.text,
          points: source.points,
          ...(source.imageId === undefined ? {} : { imageId: source.imageId }),
          ...(reveal ? { answer: source.answer } : {}),
        }
      : null,
  };
}

/**
 * The choices as the Screen shows them with Multiple choice on, whatever the setting (F201). A game
 * shuffles them; here they go by text, so the order does not give the answer away.
 */
function previewChoices(question: Question, reveal: boolean): ChoicesView | null {
  const wrong = (question.wrongChoices ?? []).filter((text) => text.trim() !== '');
  if (wrong.length === 0 || question.mode === 'typed') return null;
  const texts = [question.answer, ...wrong].sort();
  return { texts, ...(reveal && { correct: texts.indexOf(question.answer) }) };
}

export function removeQuestion(questions: readonly Question[], index: number): Question[] {
  return questions.filter((_, i) => i !== index);
}

/** Sets, replaces or (with no `imageId`) clears the image of question `id`. */
export function setQuestionImage(
  questions: readonly Question[],
  id: string,
  imageId?: string,
): Question[] {
  return questions.map((question) => {
    if (question.id !== id) return question;
    if (imageId !== undefined) return { ...question, imageId };
    const next = { ...question };
    delete next.imageId;
    return next;
  });
}

/**
 * The images `before` referenced that no question in `after` does: a removed or replaced image, or
 * one whose question was deleted. A duplicated question shares its original's image, so that image
 * stays while either still uses it.
 */
export function unusedImageIds(before: readonly Question[], after: readonly Question[]): string[] {
  const kept = new Set(after.flatMap((q) => (q.imageId === undefined ? [] : [q.imageId])));
  const dropped = before.flatMap((q) =>
    q.imageId === undefined || kept.has(q.imageId) ? [] : [q.imageId],
  );
  return [...new Set(dropped)];
}

/** Changes a question's mode; Buzz is stored as no mode. A typed question keeps its wrong choices for a switch back. */
export function setMode(question: Question, mode: QuestionMode): Question {
  const next = { ...question };
  if (mode === 'buzz') delete next.mode;
  else next.mode = mode;
  return next;
}

/** The question with these wrong choices; an empty list is stored as none. */
function withWrongChoices(question: Question, wrongChoices: string[]): Question {
  const next: Question = { ...question, wrongChoices };
  if (wrongChoices.length === 0) delete next.wrongChoices;
  return next;
}

export function canAddWrongChoice(question: Question): boolean {
  return (question.wrongChoices?.length ?? 0) < WRONG_CHOICES_MAX;
}

/** Appends a blank wrong choice, up to 3. */
export function addWrongChoice(question: Question): Question {
  if (!canAddWrongChoice(question)) return question;
  return withWrongChoices(question, [...(question.wrongChoices ?? []), '']);
}

export function setWrongChoice(question: Question, index: number, text: string): Question {
  return withWrongChoices(
    question,
    (question.wrongChoices ?? []).map((choice, i) => (i === index ? text : choice)),
  );
}

export function removeWrongChoice(question: Question, index: number): Question {
  return withWrongChoices(
    question,
    (question.wrongChoices ?? []).filter((_, i) => i !== index),
  );
}

function wrongChoiceError(question: Question, index: number): string | undefined {
  const choices = question.wrongChoices ?? [];
  const text = choices[index]!.trim();
  if (text === '') return WRONG_CHOICE_BLANK;
  const key = normaliseAnswer(text);
  if (key === normaliseAnswer(question.answer)) return 'This is the same as the answer.';
  if (choices.slice(0, index).some((other) => normaliseAnswer(other) === key)) {
    return 'This is the same as another choice.';
  }
  return tooLong(text, CHOICE_TEXT_MAX);
}

function tooLong(value: string, max: number): string | undefined {
  return value.length > max ? `Up to ${max} characters.` : undefined;
}

/** The inline errors for one question card, after trimming as play would. */
export function questionErrors(question: Question): QuestionErrors {
  const errors: QuestionErrors = {};
  const text = question.text.trim();
  const answer = question.answer.trim();

  if (text.length === 0 && question.imageId === undefined) {
    errors.text = 'Write the question, or add an image.';
  } else {
    const long = tooLong(text, QUESTION_TEXT_MAX);
    if (long) errors.text = long;
  }

  if (answer.length === 0) errors.answer = 'The answer is required.';
  else {
    const long = tooLong(answer, ANSWER_MAX);
    if (long) errors.answer = long;
  }

  const notes = tooLong((question.hostNotes ?? '').trim(), HOST_NOTES_MAX);
  if (notes) errors.hostNotes = notes;

  if (question.mode !== 'typed') {
    for (const index of (question.wrongChoices ?? []).keys()) {
      const error = wrongChoiceError(question, index);
      if (error) errors[`wrongChoice${index}`] = error;
    }
  }
  return errors;
}

export function titleError(title: string): string | undefined {
  const trimmed = title.trim();
  if (trimmed.length === 0) return 'The set needs a title.';
  return tooLong(trimmed, SET_TITLE_MAX);
}

/** The set with the typed category, or without one when the field is blank. */
export function withCategory(set: QuestionSet, category: string): QuestionSet {
  if (category.trim() !== '') return { ...set, category };
  const rest = { ...set };
  delete rest.category;
  return rest;
}

/** The set with a difficulty, or without one for None (''). */
export function withDifficulty(set: QuestionSet, difficulty: Difficulty | ''): QuestionSet {
  if (difficulty !== '') return { ...set, difficulty };
  const rest = { ...set };
  delete rest.difficulty;
  return rest;
}

/** The categories saved sets already use, each once ignoring case (the first spelling wins), A–Z. */
export function categoriesInUse(sets: readonly QuestionSet[]): string[] {
  const byKey = new Map<string, string>();
  for (const { category } of sets) {
    const trimmed = category?.trim();
    if (trimmed && !byKey.has(trimmed.toLowerCase())) byKey.set(trimmed.toLowerCase(), trimmed);
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

/** Reads the points field. Anything but a whole number in range is refused and not saved. */
export function parsePoints(raw: string): { ok: true; points: number } | { ok: false } {
  if (!/^\d+$/.test(raw.trim())) return { ok: false };
  const points = Number(raw.trim());
  return points >= POINTS_MIN && points <= POINTS_MAX ? { ok: true, points } : { ok: false };
}

/** True when the question has a problem the editor would show: the toolbar count and the outline's dot (EDT-10). */
export function needsAttention(question: Question): boolean {
  return Object.keys(questionErrors(question)).length > 0;
}

/** The outline entry's text (EDT-02): the question, or what stands in for it. CSS truncates it. */
export function outlineText(question: Question): string {
  const text = question.text.trim().replace(/\s+/g, ' ');
  if (text) return text;
  return question.imageId === undefined ? '(no text)' : 'Image question';
}

export const MODE_LABELS: Record<QuestionMode, string> = {
  buzz: 'Buzz',
  typed: 'Typed',
};
