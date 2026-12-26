import { describe, expect, it } from 'vitest';
import { acceptedAnswers, wrongChoicesFor } from './wrongChoices.js';

describe('acceptedAnswers', () => {
  it('reads each answer after "accept", up to the full stop', () => {
    expect(acceptedAnswers('Also accept: JFK, Kennedy or Jack (John). Shot in Dallas.')).toEqual([
      'JFK',
      'Kennedy',
      'Jack',
      'John',
    ]);
    expect(acceptedAnswers('Not the Euphrates.')).toEqual([]);
    expect(acceptedAnswers()).toEqual([]);
  });
});

describe('wrongChoicesFor', () => {
  const nile = { answer: 'The Nile', hostNotes: 'Also accept: Nile.' };

  it('trims them and keeps the first three', () => {
    expect(wrongChoicesFor([' Congo ', 'Niger', 'Volta', 'Zambezi'], nile)).toEqual([
      'Congo',
      'Niger',
      'Volta',
    ]);
  });

  it('skips a repeat, the answer, an accepted answer, a blank, a long one and a non-string', () => {
    const bad = ['the  nile', 'NILE', ' ', 'x'.repeat(81), 7, null, 'Congo', 'cóngo'];
    expect(wrongChoicesFor([...bad, 'Niger', 'Volta'], nile)).toEqual(['Congo', 'Niger', 'Volta']);
  });

  it('is none when fewer than three are left, or it is not a list', () => {
    expect(wrongChoicesFor(['Congo', 'Niger', 'Nile'], nile)).toBeUndefined();
    expect(wrongChoicesFor('Congo', nile)).toBeUndefined();
    expect(wrongChoicesFor(undefined, nile)).toBeUndefined();
  });
});
