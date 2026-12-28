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

/** When more cards than this move at once it is a deal: they are swept into a face-down pile and dealt out again. */
const DEAL_FROM = 6;
const DEAL_STAGGER = 16;
const DEAL_FLIGHT = 420;
const GATHER = 340;
const PILE_REST = 160;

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
  const duration = clamp(140 + Math.hypot(dx, dy) * 0.5, 160, 320);
  play(element, [
    { translate: `${dx}px ${dy}px`, easing: EASE_OUT },
    { translate: '0px 0px' }
  ], duration, 0);
}

/** A card sent on its way: it rises, leans into the journey and lands. The further, the higher and the longer. */
function fly(element: HTMLElement, dx: number, dy: number) {
  const distance = Math.hypot(dx, dy);
  const reach = distance / element.offsetWidth;
  const options = play(element, [
    { translate: `${dx}px ${dy}px`, scale: '1', rotate: '0deg', easing: EASE_OUT },
    { scale: String(1 + clamp(0.04 + reach * 0.012, 0, 0.12)), rotate: `${clamp(-dx / element.offsetWidth, -4, 4)}deg`, offset: 0.4, easing: EASE_IN },
    { translate: '0px 0px', scale: '1', rotate: '0deg' }
  ], clamp(240 + reach * 28, 260, 520), 0);
  // The shadow belongs to the image inside the button (see deck.css).
  const image = element.firstElementChild;
  image?.getAnimations().filter((animation) => animation.id === 'flip').forEach((animation) => animation.cancel());
  image?.animate([
    { boxShadow: RESTING, easing: EASE_OUT },
    { boxShadow: LIFTED, offset: 0.4, easing: EASE_IN },
    { boxShadow: RESTING }
  ], options);
}

/**
 * How far the element is from the pile the cards are dealt from, at the bottom edge of the
 * screen, and a small tilt of its own so the pile looks stacked by hand.
 */
function pile(container: HTMLElement, element: HTMLElement, index: number) {
  const x = (container.clientWidth - element.offsetWidth) / 2 - element.offsetLeft;
  const bottom = window.innerHeight - container.getBoundingClientRect().top;
  const y = bottom - element.offsetHeight * 1.08 - element.offsetTop;
  return { at: `${x}px ${y}px`, tilt: `${((index * 37) % 9) - 4}deg` };
}

/** Shows the back of the card between the two offsets (0 to 1) of an animation with these options. */
function turn(element: HTMLElement, from: number, to: number, options: KeyframeAnimationOptions) {
  const back = element.querySelector('.back');
  back?.getAnimations().forEach((animation) => animation.cancel());
  back?.animate([
    { opacity: from > 0 ? 0 : 1, easing: 'step-end' },
    ...(from > 0 ? [{ opacity: 1, offset: from, easing: 'step-end' }] : []),
    { opacity: 0, offset: to },
    { opacity: 0 }
  ], options);
}

const FACE = '1 1';
const EDGE = '0.04 1';
/** Where in its flight from the pile a card is on edge, and where it lies face up. */
const TURN = 0.3;
const TURNED = 0.6;

/** The first cards on the table: dealt from the pile face down, turning over on the way. */
function deal(container: HTMLElement, element: HTMLElement, index: number, order: number) {
  const { at, tilt } = pile(container, element, index);
  const options = play(element, [
    { translate: at, rotate: tilt, scale: FACE, easing: EASE_OUT },
    { scale: EDGE, offset: TURN },
    { scale: FACE, offset: TURNED },
    { translate: '0px 0px', rotate: '0deg', scale: FACE }
  ], DEAL_FLIGHT, order * DEAL_STAGGER);
  turn(element, 0, TURN, options);
}

/** A new round or a new game: the card is swept into the pile and turned over, waits its turn and is dealt to its new slot. */
function redeal(container: HTMLElement, element: HTMLElement, index: number, dx: number, dy: number, order: number) {
  const { at, tilt } = pile(container, element, index);
  const wait = GATHER + PILE_REST + order * DEAL_STAGGER;
  const total = wait + DEAL_FLIGHT;
  const gathered = GATHER / total;
  const leaves = wait / total;
  const flight = DEAL_FLIGHT / total;
  const options = play(element, [
    { translate: `${dx}px ${dy}px`, rotate: '0deg', scale: FACE, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
    { scale: EDGE, offset: gathered * 0.5 },
    { translate: at, rotate: tilt, scale: FACE, offset: gathered },
    { translate: at, rotate: tilt, scale: FACE, offset: leaves, easing: EASE_OUT },
    { scale: EDGE, offset: leaves + flight * TURN },
    { scale: FACE, offset: leaves + flight * TURNED },
    { translate: '0px 0px', rotate: '0deg', scale: FACE }
  ], total, 0);
  turn(element, gathered * 0.5, leaves + flight * TURN, options);
}

/**
 * A gap is not on the table before the deal reaches it: it appears when the card
 * that would have been dealt there, `order` cards into the deal, would have landed.
 */
function reveal(element: HTMLElement, order: number, wait: number) {
  element.getAnimations().filter((animation) => animation.id === 'flip').forEach((animation) => animation.cancel());
  element.animate([{ opacity: 0 }, { opacity: 1 }], { id: 'flip', duration: 200, delay: wait + order * DEAL_STAGGER + DEAL_FLIGHT * TURNED, fill: 'backwards' });
}

/**
 * Animates every card from the slot it was in to the slot it is in now, whatever
 * moved it: a drop, a double-click, an undo or a reshuffle. `release` names a card
 * that was just let go of mid-air; that one starts from where the pointer left it.
 * Many cards at once are a deal: swept into a pile in the middle and dealt out again.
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
      let order = 0;
      deck.forEach((card, index) => {
        const element = elements[index];
        if (element && isGap(card)) {
          reveal(element, order, 0);
        } else if (element) {
          deal(container, element, index, order);
          order += 1;
        }
      });
      return;
    }

    const origin = container.getBoundingClientRect();
    const flights: { element: HTMLElement; index: number; dx: number; dy: number }[] = [];
    const stayed: typeof flights = [];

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
        flights.push({ element, index, dx: source.offsetLeft - element.offsetLeft, dy: source.offsetTop - element.offsetTop });
      } else if (card.roundPlaced === null) {
        stayed.push({ element, index, dx: 0, dy: 0 });
      }
    });
    // In a deal a loose card that happens to get its old slot back goes through the pile like the rest.
    if (flights.length > DEAL_FROM) {
      flights.push(...stayed);
      // Dealt in the order of the board, row by row, whichever way a card got on the list.
      flights.sort((one, other) => one.index - other.index);
    }

    if (flights.length > DEAL_FROM) {
      flights.forEach(({ element, index, dx, dy }, order) => redeal(container, element, index, dx, dy, order));
      deck.forEach((card, index) => {
        if (isGap(card) && elements[index]) {
          reveal(elements[index], flights.filter((flight) => flight.index < index).length, GATHER + PILE_REST);
        }
      });
    } else {
      flights.forEach(({ element, dx, dy }) => fly(element, dx, dy));
    }
  }, [boardRef, deck, releaseRef, ready, tick]);
}
