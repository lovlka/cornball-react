import { useLayoutEffect, useRef, type RefObject } from 'react';
import { isGap } from '../game/rules';
import type { Card } from '../game/types';

export interface Release {
  id: string;
  left: number;
  top: number;
}

const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const EASE_IN = 'cubic-bezier(0.5, 0, 0.9, 0.6)';
const RESTING = '0 1px 1px rgb(0 0 0 / 30%), 0 2px 5px rgb(0 0 0 / 22%)';
const LIFTED = '0 0.4rem 0.6rem rgb(0 0 0 / 25%), 0 1.2rem 2rem rgb(0 0 0 / 35%)';

/** When more cards than this move at once it is a deal, and they leave one after the other. */
const DEAL_FROM = 6;
const DEAL_STAGGER = 14;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function play(element: HTMLElement, keyframes: Keyframe[], duration: number, delay: number) {
  const options = { id: 'flip', duration, delay, fill: 'backwards' } as const;
  element.getAnimations().filter((animation) => animation.id === 'flip').forEach((animation) => animation.cancel());
  element.animate(keyframes.map((keyframe) => ({ ...keyframe, zIndex: 50 })), options);
  return options;
}

/**
 * A card let go of mid-air only has to come home: it is already lifted, and the
 * style sheet takes the lift off its image as soon as it is no longer held.
 */
function settle(element: HTMLElement, dx: number, dy: number) {
  play(element, [
    { translate: `${dx}px ${dy}px`, easing: EASE_OUT },
    { translate: '0px 0px' }
  ], clamp(140 + Math.hypot(dx, dy) * 0.5, 160, 320), 0);
}

/** A card sent on its way: it rises, leans into the journey and lands. The further, the higher and the longer. */
function fly(element: HTMLElement, dx: number, dy: number, delay: number) {
  const distance = Math.hypot(dx, dy);
  const reach = distance / element.offsetWidth;
  const options = play(element, [
    { translate: `${dx}px ${dy}px`, scale: '1', rotate: '0deg', easing: EASE_OUT },
    { scale: String(1 + clamp(0.04 + reach * 0.012, 0, 0.12)), rotate: `${clamp(-dx / element.offsetWidth, -4, 4)}deg`, offset: 0.4, easing: EASE_IN },
    { translate: '0px 0px', scale: '1', rotate: '0deg' }
  ], clamp(240 + reach * 28, 260, 520), delay);
  // The shadow belongs to the image inside the button (see deck.css).
  const image = element.firstElementChild;
  image?.getAnimations().filter((animation) => animation.id === 'flip').forEach((animation) => animation.cancel());
  image?.animate([
    { boxShadow: RESTING, easing: EASE_OUT },
    { boxShadow: LIFTED, offset: 0.4, easing: EASE_IN },
    { boxShadow: RESTING }
  ], options);
}

/** The first cards on the table: dealt from the top left corner, one after the other. */
function deal(element: HTMLElement, index: number) {
  play(element, [
    { translate: `${-element.offsetLeft}px ${-element.offsetTop - element.offsetHeight / 2}px`, opacity: 0, rotate: '-8deg', easing: EASE_OUT },
    { opacity: 1, offset: 0.4 },
    { translate: '0px 0px', opacity: 1, rotate: '0deg' }
  ], 380, index * 9);
}

/**
 * Animates every card from the slot it was in to the slot it is in now, whatever
 * moved it: a drop, a double-click, an undo or a reshuffle. `release` names a card
 * that was just let go of mid-air; that one starts from where the pointer left it.
 * Nothing moves until the board is `ready` to be seen; then the cards are dealt.
 *
 * Positions are remembered as slot indexes and measured only when needed, so a
 * resize between two moves cannot leave stale coordinates behind.
 */
export function useFlip(boardRef: RefObject<HTMLElement | null>, deck: readonly Card[], releaseRef: RefObject<Release | null>, ready: boolean, tick: unknown): void {
  const slots = useRef(new Map<string, number>());
  const dealt = useRef(false);

  useLayoutEffect(() => {
    const container = boardRef.current;
    const previous = slots.current;
    const dropped = releaseRef.current;
    releaseRef.current = null;
    slots.current = new Map(deck.map((card, index) => [card.id, index]));

    if (!container || !ready || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const elements = Array.from(container.children) as HTMLElement[];

    if (!dealt.current) {
      dealt.current = true;
      deck.forEach((card, index) => {
        const element = elements[index];
        if (element && !isGap(card)) {
          deal(element, index);
        }
      });
      return;
    }

    const origin = container.getBoundingClientRect();
    const flights: { element: HTMLElement; dx: number; dy: number }[] = [];

    deck.forEach((card, index) => {
      const element = elements[index];
      if (!element || isGap(card)) {
        return;
      }
      if (dropped?.id === card.id) {
        const dx = dropped.left - (origin.left + element.offsetLeft);
        const dy = dropped.top - (origin.top + element.offsetTop);
        if (dx !== 0 || dy !== 0) {
          settle(element, dx, dy);
        }
        return;
      }
      const from = previous.get(card.id);
      const source = from === undefined || from === index ? undefined : elements[from];
      if (source) {
        flights.push({ element, dx: source.offsetLeft - element.offsetLeft, dy: source.offsetTop - element.offsetTop });
      }
    });

    const stagger = flights.length > DEAL_FROM ? DEAL_STAGGER : 0;
    flights.forEach(({ element, dx, dy }, order) => fly(element, dx, dy, order * stagger));
  }, [boardRef, deck, releaseRef, ready, tick]);
}
