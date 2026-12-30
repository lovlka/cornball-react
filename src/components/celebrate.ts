import { useEffect, useRef, useState } from 'react';
import { placedInRows } from '../game/rules';
import type { GameState } from '../game/types';
import { ROW_CELEBRATION_MS } from './finale';

/** The cards of a finished row: the two to the king. */
const ROW = 12;

export function still(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Calls `onFinish` with the row that a move just finished. Only the move after the last one
 * counts: a board that is loaded with a finished row celebrates nothing.
 */
export function useFinishedRow({ deck, moves }: GameState, onFinish: (row: number) => void) {
  const before = useRef<{ rows: number[]; moves: number } | null>(null);
  const callback = useRef(onFinish);
  useEffect(() => {
    callback.current = onFinish;
  });
  useEffect(() => {
    const rows = placedInRows(deck);
    const was = before.current;
    before.current = { rows, moves };
    if (was && moves === was.moves + 1) {
      rows.forEach((placed, row) => {
        if (placed === ROW && was.rows[row]! < ROW) {
          callback.current(row);
        }
      });
    }
  }, [deck, moves]);
}

/**
 * True while a row that the last move finished is being celebrated. A dialog that the same move
 * brings up (round over, game over) waits for it, so that it does not cover the glint.
 */
export function useRowCelebration({ deck, moves }: GameState): boolean {
  const [seen, setSeen] = useState(() => ({ deck, moves, rows: placedInRows(deck) }));
  const [celebrating, setCelebrating] = useState(false);
  if (seen.deck !== deck) {
    const rows = placedInRows(deck);
    setSeen({ deck, moves, rows });
    setCelebrating(!still() && moves === seen.moves + 1 && rows.some((placed, row) => placed === ROW && seen.rows[row]! < ROW));
  }
  useEffect(() => {
    if (!celebrating) {
      return;
    }
    const timer = setTimeout(() => setCelebrating(false), ROW_CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [celebrating]);
  return celebrating;
}

function between(low: number, high: number): number {
  return low + Math.random() * (high - low);
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

/** A layer over the whole screen that removes itself when the last piece in it has come to rest. */
function layer(className: string, pieces: (layer: HTMLElement) => Animation[]) {
  const element = document.createElement('div');
  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  document.body.append(element);
  void Promise.allSettled(pieces(element).map((animation) => animation.finished)).then(() => element.remove());
}

const CONFETTI = 120;
/** Straw first: the hat is being thrown, and it sheds. */
const CONFETTI_KINDS = [
  { className: 'straw', colours: ['var(--straw)', 'var(--straw-dark)'] },
  { className: 'straw', colours: ['var(--straw)', 'var(--straw-dark)'] },
  { className: 'bit', colours: ['var(--paper)', 'var(--band)', 'var(--straw)'] }
] as const;

/** Straw and scraps of paper rain over the table when the game is won. */
export function confetti(delay: number) {
  if (still()) {
    return;
  }
  layer('confetti', (element) => Array.from({ length: CONFETTI }, () => {
    const kind = pick(CONFETTI_KINDS);
    const piece = document.createElement('i');
    piece.className = kind.className;
    piece.style.left = `${between(-5, 105)}%`;
    piece.style.background = pick(kind.colours);
    element.append(piece);
    const drift = between(-12, 12);
    const sway = between(-6, 6);
    const spin = between(-720, 720);
    const tumble = between(360, 1440);
    const fall = piece.animate([
      { transform: `translate3d(0, -10vh, 0) rotate(${between(0, 360)}deg) rotateX(0deg)` },
      { transform: `translate3d(${sway}vw, 50vh, 0) rotate(${spin / 2}deg) rotateX(${tumble / 2}deg)`, offset: 0.5 },
      { transform: `translate3d(${drift}vw, 112vh, 0) rotate(${spin}deg) rotateX(${tumble}deg)` }
    ], { duration: between(2200, 3800), delay: delay + between(0, 1300), easing: 'cubic-bezier(0.3, 0.1, 0.7, 0.9)', fill: 'backwards' });
    // A piece that has landed would jump back to the top of the screen, where it started.
    fall.onfinish = () => piece.remove();
    return fall;
  }));
}
