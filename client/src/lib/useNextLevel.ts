// "Play this category again" on Game over (F198): the levels of the category just played.

import { useEffect, useState } from 'react';
import type { Difficulty, QuestionSet, ScreenView } from '../../../shared/types.js';
import { loadBuiltInSets } from './builtInSets.js';
import { levelsOf, pickerSections } from './categoryCards.js';
import { hostNextSet } from './hostRoom.js';

export interface CategoryLevels {
  category: string;
  /** The level just played. */
  finished: Difficulty;
  /** The levels the category has, Easy to Hard. */
  levels: { level: Difficulty; set: QuestionSet }[];
}

/**
 * The levels of the built-in category `setId` belongs to, or null when it is not one: a My set, a
 * built game, a built-in with no level, or Free play.
 */
export function categoryLevels(
  builtIn: readonly QuestionSet[],
  setId: string,
): CategoryLevels | null {
  for (const card of pickerSections([], builtIn, {}, (set) => set.id).builtIn) {
    if (card.kind !== 'category') continue;
    const levels = levelsOf(card).map((level) => ({ level, set: card.levels[level]!.set }));
    const finished = levels.find(({ set }) => set.id === setId);
    if (finished) return { category: card.name, finished: finished.level, levels };
  }
  return null;
}

type LevelsRoom = Pick<
  ScreenView,
  'code' | 'phase' | 'freePlay' | 'setId' | 'category' | 'difficulty'
>;

export interface NextLevel extends CategoryLevels {
  /** A level is on its way to the room. */
  starting: boolean;
  /** Loads a level into the room, scores kept; the room goes back to its lobby. */
  start: (set: QuestionSet) => void;
}

/**
 * Null until the game is over and the built-in sets are in, and for good when they can't be
 * fetched: New game is still there. A refusal, such as another device being first, goes to `onNotice`.
 */
export function useNextLevel(
  view: LevelsRoom,
  hostToken: string,
  onNotice: (message: string) => void,
): NextLevel | null {
  const [builtIn, setBuiltIn] = useState<readonly QuestionSet[] | null>(null);
  const [starting, setStarting] = useState(false);
  const offered =
    view.phase === 'FINAL' && !view.freePlay && view.category !== null && view.difficulty !== null;

  useEffect(() => {
    if (!offered) return;
    let live = true;
    loadBuiltInSets().then(
      (sets) => live && setBuiltIn(sets),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [offered]);

  const found = offered && builtIn ? categoryLevels(builtIn, view.setId) : null;
  if (!found) return null;
  return {
    ...found,
    starting,
    start: (set) => {
      setStarting(true);
      hostNextSet(view.code, hostToken, set, true)
        .catch((caught: unknown) => onNotice((caught as Error).message))
        .finally(() => setStarting(false));
    },
  };
}
