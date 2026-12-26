import { useEffect, useRef } from 'react';
import type { PlayerView } from '../../../shared/types.js';
import { useRoomStore } from './roomStore.js';
import { playSound, startSounds } from './sounds.js';

/**
 * The buzz sound on the phone that won the buzz, in Free play with no Screen connected (F189): with
 * one, the Screen plays it. It follows the `fx`, which the server sends once per win, so a reconnect
 * never replays it. Only events after mount count, as in `useScreenSounds`.
 *
 * Howler loads as soon as the room is Free play, never in a question-set game. It has to be there
 * before the buzz: its own listeners unlock the audio on the phone's next touch or key, which is at
 * the latest the winning press, and a sound played before that waits for it.
 */
export function useWinnerSound({ freePlay, screenConnected, me }: PlayerView): void {
  const event = useRoomStore((state) => state.fx);
  const handledSeq = useRef(event?.seq ?? 0);

  useEffect(() => {
    if (freePlay) void startSounds(['buzz']);
  }, [freePlay]);

  useEffect(() => {
    if (!event || event.seq <= handledSeq.current) return;
    handledSeq.current = event.seq;
    const { fx } = event;
    if (!freePlay || screenConnected || fx.kind !== 'buzz' || fx.playerId !== me.id) return;
    playSound('buzz');
  }, [event, freePlay, screenConnected, me.id]);
}
