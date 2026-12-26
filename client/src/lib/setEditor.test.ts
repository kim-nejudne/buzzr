import { describe, expect, it } from 'vitest';
import {
  ANSWER_MAX,
  CHOICE_TEXT_MAX,
  DEFAULT_POINTS,
  HOST_NOTES_MAX,
  MAX_QUESTIONS_PER_SET,
  POINTS_MAX,
  QUESTION_TEXT_MAX,
  SET_TITLE_MAX,
} from '../../../shared/constants.js';
import type { Question, QuestionSet } from '../../../shared/types.js';
import {
  addQuestion,
  addWrongChoice,
  canAddQuestion,
  canAddWrongChoice,
  categoriesInUse,
  duplicateQuestion,
  MODE_LABELS,
  moveQuestion,
  needsAttention,
  newQuestion,
  outlineText,
  parsePoints,
  previewView,
  questionErrors,
  removeQuestion,
  removeWrongChoice,
  reorderQuestions,
  setMode,
  setQuestionImage,
  setWrongChoice,
  titleError,
  unusedImageIds,
  withCategory,
  withDifficulty,
} from './setEditor.js';

function q(id: string, overrides: Partial<Question> = {}): Question {
  return { id, text: `Q ${id}`, answer: `A ${id}`, points: 100, ...overrides };
}

const ids = (questions: Question[]) => questions.map((question) => question.id);
const full = Array.from({ length: MAX_QUESTIONS_PER_SET }, (_, i) => q(`q${i}`));

describe('set editor edits', () => {
  it('a new question is empty and worth the default points', () => {
    expect(newQuestion('n')).toEqual({ id: 'n', text: '', answer: '', points: DEFAULT_POINTS });
  });

  it('adds a question at the end, up to the 100-question cap', () => {
    expect(ids(addQuestion([q('a')], 'n'))).toEqual(['a', 'n']);
    expect(canAddQuestion(full.slice(1))).toBe(true);
    expect(canAddQuestion(full)).toBe(false);
    expect(addQuestion(full, 'n')).toHaveLength(MAX_QUESTIONS_PER_SET);
  });

  it('moves a question up or down one place, and not past either end', () => {
    const list = [q('a'), q('b'), q('c')];
    expect(ids(moveQuestion(list, 1, -1))).toEqual(['b', 'a', 'c']);
    expect(ids(moveQuestion(list, 1, 1))).toEqual(['a', 'c', 'b']);
    expect(ids(moveQuestion(list, 0, -1))).toEqual(['a', 'b', 'c']);
    expect(ids(moveQuestion(list, 2, 1))).toEqual(['a', 'b', 'c']);
  });

  it('duplicates a question right after the original under a new id', () => {
    const list = [q('a', { hostNotes: 'n' }), q('b')];
    const next = duplicateQuestion(list, 0, 'copy');
    expect(ids(next)).toEqual(['a', 'copy', 'b']);
    expect(next[1]).toEqual({ ...list[0], id: 'copy' });
  });

  it('refuses to duplicate at the cap', () => {
    expect(duplicateQuestion(full, 0, 'copy')).toHaveLength(MAX_QUESTIONS_PER_SET);
  });

  it('deletes only the question at the index', () => {
    expect(ids(removeQuestion([q('a'), q('b'), q('c')], 1))).toEqual(['a', 'c']);
  });

  it('a drag drop moves the dragged question to the place of the one it was dropped on', () => {
    const list = [q('a'), q('b'), q('c'), q('d')];
    expect(ids(reorderQuestions(list, 'a', 'c'))).toEqual(['b', 'c', 'a', 'd']);
    expect(ids(reorderQuestions(list, 'd', 'b'))).toEqual(['a', 'd', 'b', 'c']);
    expect(ids(reorderQuestions(list, 'b', 'b'))).toEqual(['a', 'b', 'c', 'd']);
    expect(ids(reorderQuestions(list, 'gone', 'b'))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('sets, replaces and clears the image of one question only', () => {
    const list = [q('a'), q('b', { imageId: 'img-b' })];
    expect(setQuestionImage(list, 'a', 'img-a')[0]).toEqual(q('a', { imageId: 'img-a' }));
    expect(setQuestionImage(list, 'b', 'img-new')[1]!.imageId).toBe('img-new');
    expect(setQuestionImage(list, 'b')[1]).toEqual(q('b'));
    expect(setQuestionImage(list, 'b')[1]).not.toHaveProperty('imageId');
    expect(setQuestionImage(list, 'gone', 'img-x')).toEqual(list);
  });

  it('an image no question uses any more is unused: removed, replaced or its question deleted', () => {
    const before = [q('a', { imageId: 'img-a' }), q('b', { imageId: 'img-b' }), q('c')];
    expect(unusedImageIds(before, before)).toEqual([]);
    expect(unusedImageIds(before, [q('a'), before[1]!, before[2]!])).toEqual(['img-a']);
    expect(unusedImageIds(before, [q('a', { imageId: 'img-new' }), before[1]!])).toEqual(['img-a']);
    expect(unusedImageIds(before, removeQuestion(before, 1))).toEqual(['img-b']);
  });

  it('an image a duplicated question still shares stays in use until both let go of it', () => {
    const before = duplicateQuestion([q('a', { imageId: 'img-a' })], 0, 'copy');
    expect(unusedImageIds(before, removeQuestion(before, 0))).toEqual([]);
    expect(unusedImageIds(before, [])).toEqual(['img-a']);
  });
});

describe('set editor preview', () => {
  const set: QuestionSet = {
    id: 's',
    title: 'Quiz',
    questions: [q('a', { hostNotes: 'Secret notes' }), q('b', { imageId: 'img', points: 300 })],
    createdAt: 1,
    updatedAt: 2,
    schemaVersion: 1,
  };

  it('shows the question as the Screen gets it when shown: number, count and buzzers locked', () => {
    const view = previewView(set, 1);
    expect(view).toMatchObject({ role: 'screen', phase: 'QUESTION', questionIndex: 1 });
    expect(view.questionCount).toBe(2);
    expect(view.question).toEqual({ id: 'b', text: 'Q b', imageId: 'img', points: 300 });
  });

  it('never carries the answer or host notes', () => {
    const json = JSON.stringify(previewView(set, 0));
    expect(json).not.toContain('A a');
    expect(json).not.toContain('Secret notes');
  });

  it('the reveal variant is the Screen at REVEAL: the answer, no notes and no scorer', () => {
    const view = previewView(set, 0, true);
    expect(view).toMatchObject({ phase: 'REVEAL', questionIndex: 0, scorerId: null, players: [] });
    expect(view.question).toEqual({ id: 'a', text: 'Q a', points: 100, answer: 'A a' });
    expect(JSON.stringify(view)).not.toContain('Secret notes');
  });
});

describe('set editor preview of a typed question', () => {
  const set: QuestionSet = {
    id: 's',
    title: 'Quiz',
    questions: [],
    createdAt: 1,
    updatedAt: 2,
    schemaVersion: 1,
  };

  it('a typed question has progress with nobody answering, groups only in the reveal (F87)', () => {
    const typed: QuestionSet = {
      ...set,
      questions: [q('t', { mode: 'typed', answer: 'Lyon', hostNotes: 'Lugdunum' })],
    };
    const view = previewView(typed, 0);
    expect(view.typed).toEqual({ answered: 0, expected: 0, timer: null, closed: false });
    expect(JSON.stringify(view)).not.toContain('Lugdunum');
    expect(previewView(typed, 0, true).typed?.groups).toEqual([]);
    expect(previewView(set, 0).typed).toBeNull();
  });
});

describe('set editor field checks', () => {
  it('a complete question has no errors', () => {
    expect(questionErrors(q('a', { hostNotes: 'Also: B' }))).toEqual({});
  });

  it('requires question text unless an image is present', () => {
    expect(questionErrors(q('a', { text: '  ' })).text).toBe(
      'Write the question, or add an image.',
    );
    expect(questionErrors(q('a', { text: '', imageId: 'img' })).text).toBeUndefined();
  });

  it('requires an answer', () => {
    expect(questionErrors(q('a', { answer: ' ' })).answer).toBe('The answer is required.');
  });

  it('applies the spec limits after trimming', () => {
    const errors = questionErrors(
      q('a', {
        text: 'x'.repeat(QUESTION_TEXT_MAX + 1),
        answer: 'x'.repeat(ANSWER_MAX + 1),
        hostNotes: 'x'.repeat(HOST_NOTES_MAX + 1),
      }),
    );
    expect(errors).toEqual({
      text: `Up to ${QUESTION_TEXT_MAX} characters.`,
      answer: `Up to ${ANSWER_MAX} characters.`,
      hostNotes: `Up to ${HOST_NOTES_MAX} characters.`,
    });
    expect(questionErrors(q('a', { text: ` ${'x'.repeat(QUESTION_TEXT_MAX)} ` }))).toEqual({});
  });

  it('requires a set title of at most 100 characters', () => {
    expect(titleError(' ')).toBe('The set needs a title.');
    expect(titleError('x'.repeat(SET_TITLE_MAX + 1))).toBe(`Up to ${SET_TITLE_MAX} characters.`);
    expect(titleError('Quiz')).toBeUndefined();
  });

  it('accepts points only as a whole number from 0 to 10000', () => {
    expect(parsePoints('250')).toEqual({ ok: true, points: 250 });
    expect(parsePoints('0')).toEqual({ ok: true, points: 0 });
    expect(parsePoints(String(POINTS_MAX))).toEqual({ ok: true, points: POINTS_MAX });
    for (const raw of ['', '-5', '2.5', '1e3', 'abc', String(POINTS_MAX + 1)]) {
      expect(parsePoints(raw)).toEqual({ ok: false });
    }
  });
});

describe('category and difficulty', () => {
  const base: QuestionSet = {
    id: 's',
    title: 'Quiz',
    questions: [],
    createdAt: 1,
    updatedAt: 1,
    schemaVersion: 1,
  };

  it('withCategory keeps what was typed and drops a blank category', () => {
    expect(withCategory(base, 'Science ').category).toBe('Science ');
    const tagged = withCategory(base, 'Science');
    expect(withCategory(tagged, '   ')).toEqual(base);
    expect(withCategory(tagged, '')).not.toHaveProperty('category');
  });

  it('withDifficulty sets a level and None removes it', () => {
    const hard = withDifficulty(base, 'hard');
    expect(hard.difficulty).toBe('hard');
    expect(withDifficulty(hard, '')).toEqual(base);
  });

  it('categoriesInUse lists each saved category once, trimmed, alphabetically', () => {
    const sets = [
      { ...base, category: 'Science' },
      { ...base, category: ' animals ' },
      { ...base, category: 'science' },
      base,
      { ...base, category: '   ' },
    ];
    expect(categoriesInUse(sets)).toEqual(['animals', 'Science']);
  });
});

describe('wrong choices in the editor (F201)', () => {
  const paris = (...wrongChoices: string[]) => q('a', { answer: 'Paris', wrongChoices });

  it('adds blank ones up to 3, writes them, and stores none once the last is removed', () => {
    const one = addWrongChoice(q('a', { answer: 'Paris' }));
    expect(one).toEqual(paris(''));
    expect(setWrongChoice(one, 0, 'Lyon')).toEqual(paris('Lyon'));
    const three = addWrongChoice(addWrongChoice(one));
    expect(canAddWrongChoice(three)).toBe(false);
    expect(addWrongChoice(three)).toEqual(three);
    expect(removeWrongChoice(paris('Lyon', 'Nice'), 0)).toEqual(paris('Nice'));
    expect(removeWrongChoice(one, 0)).toEqual(q('a', { answer: 'Paris' }));
  });

  it('flags a blank, an over-long, and one that repeats the answer or an earlier choice', () => {
    expect(questionErrors(paris('Lyon', 'Nice', 'Metz'))).toEqual({});
    expect(questionErrors(paris(' ', ' PARIS', 'x'.repeat(CHOICE_TEXT_MAX + 1)))).toEqual({
      wrongChoice0: 'Write this choice, or remove it.',
      wrongChoice1: 'This is the same as the answer.',
      wrongChoice2: `Up to ${CHOICE_TEXT_MAX} characters.`,
    });
    expect(questionErrors(paris('Orléans', 'orleans'))).toEqual({
      wrongChoice1: 'This is the same as another choice.',
    });
    expect(needsAttention(paris(''))).toBe(true);
  });

  it('a typed question is not judged by the choices it keeps', () => {
    expect(questionErrors({ ...paris('', 'Paris'), mode: 'typed' })).toEqual({});
  });

  it('the preview shows them by text, marks the answer only in the reveal, and skips a blank', () => {
    const set = (question: Question): QuestionSet => ({
      id: 's',
      title: 'Quiz',
      questions: [question],
      createdAt: 1,
      updatedAt: 2,
      schemaVersion: 1,
    });
    const view = previewView(set(paris('Rome', '', 'Lyon')), 0);
    expect(view.choices).toEqual({ texts: ['Lyon', 'Paris', 'Rome'] });
    expect(JSON.stringify(view)).not.toContain('correct');
    expect(previewView(set(paris('Rome', 'Lyon')), 0, true).choices).toEqual({
      texts: ['Lyon', 'Paris', 'Rome'],
      correct: 1,
    });
    expect(previewView(set(q('a')), 0).choices).toBeNull();
    expect(previewView(set({ ...paris('Rome'), mode: 'typed' }), 0).choices).toBeNull();
  });
});

describe('setMode', () => {
  it('stores no mode for Buzz, and a typed question keeps its wrong choices for a switch back', () => {
    const paris = q('a', { answer: 'Paris', wrongChoices: ['Lyon'] });
    const typed = setMode(paris, 'typed');
    expect(typed).toEqual({ ...paris, mode: 'typed' });
    expect(setMode(typed, 'buzz')).toEqual(paris);
  });
});

describe('outline and attention (F95)', () => {
  it('a question with any field error needs attention, a complete one does not', () => {
    expect(needsAttention(q('a'))).toBe(false);
    expect(needsAttention(q('a', { answer: ' ' }))).toBe(true);
    expect(needsAttention(q('a', { text: '' }))).toBe(true);
    expect(needsAttention(q('a', { text: '', imageId: 'img' }))).toBe(false);
    expect(needsAttention(newQuestion('n'))).toBe(true);
  });

  it('the outline shows the question on one line, or stands in for a missing text', () => {
    expect(outlineText(q('a', { text: '  Capital of\n  France? ' }))).toBe('Capital of France?');
    expect(outlineText(q('a', { text: ' ', imageId: 'img' }))).toBe('Image question');
    expect(outlineText(q('a', { text: '' }))).toBe('(no text)');
  });

  it('labels each mode for the outline badge', () => {
    expect(MODE_LABELS).toEqual({ buzz: 'Buzz', typed: 'Typed' });
  });
});
