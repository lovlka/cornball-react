import { useLayoutEffect, useRef, type RefObject } from 'react';
import { isGap } from '../game/rules';
import type { Card } from '../game/types';

export interface Release {
  id: string;
  left: number;
  top: number;
}

const DURATION = 300;
const EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/**
 * Animates every card from the slot it was in to the slot it is in now, whatever
 * moved it: a drop, a double-click, an undo or a reshuffle. `release` names a card
 * that was just let go of mid-air; that one starts from where the pointer left it.
 *
 * Positions are remembered as slot indexes and measured only when needed, so a
 * resize between two moves cannot leave stale coordinates behind.
 */
export function useFlip(boardRef: RefObject<HTMLElement | null>, deck: readonly Card[], releaseRef: RefObject<Release | null>, tick: unknown): void {
  const slots = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const container = boardRef.current;
    const previous = slots.current;
    const dropped = releaseRef.current;
    releaseRef.current = null;
    slots.current = new Map(deck.map((card, index) => [card.id, index]));

    if (!container || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const elements = Array.from(container.children) as HTMLElement[];
    const origin = container.getBoundingClientRect();

    deck.forEach((card, index) => {
      const element = elements[index];
      if (!element || isGap(card)) {
        return;
      }
      let dx: number;
      let dy: number;
      if (dropped?.id === card.id) {
        dx = dropped.left - (origin.left + element.offsetLeft);
        dy = dropped.top - (origin.top + element.offsetTop);
      } else {
        const from = previous.get(card.id);
        const source = from === undefined || from === index ? undefined : elements[from];
        if (!source) {
          return;
        }
        dx = source.offsetLeft - element.offsetLeft;
        dy = source.offsetTop - element.offsetTop;
      }
      if (dx === 0 && dy === 0) {
        return;
      }
      element.getAnimations().filter((animation) => animation.id === 'flip').forEach((animation) => animation.cancel());
      element.animate(
        [{ transform: `translate(${dx}px, ${dy}px)`, zIndex: 50 }, { transform: 'none', zIndex: 50 }],
        { id: 'flip', duration: DURATION, easing: EASING }
      );
    });
  }, [boardRef, deck, releaseRef, tick]);
}
