import { useEffect, useRef } from 'react';
import { placedInRows } from '../game/rules';
import type { GameState } from '../game/types';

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

const SPARKS = 16;
const SPARK_COLOURS = ['var(--straw)', 'var(--straw)', 'var(--straw-dark)', 'var(--paper)'] as const;

/** A burst of sparks from a point on the screen, for the king that finishes a row. */
export function sparks(x: number, y: number, delay: number) {
  if (still()) {
    return;
  }
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  layer('sparks', (element) => Array.from({ length: SPARKS }, (_, index) => {
    const spark = document.createElement('i');
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.width = `${between(0.7, 1.5)}rem`;
    spark.style.background = pick(SPARK_COLOURS);
    element.append(spark);
    const angle = (index / SPARKS) * Math.PI * 2 + between(-0.2, 0.2);
    const reach = between(4, 8.5) * rem;
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach;
    const turn = between(-140, 140);
    return spark.animate([
      { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.75}px), calc(-50% + ${dy * 0.75}px)) rotate(${turn * 0.6}deg) scale(1)`, opacity: 1, offset: 0.4 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + rem}px)) rotate(${turn}deg) scale(0)`, opacity: 0.6 }
    ], { duration: between(650, 950), delay: delay + between(0, 90), easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)', fill: 'backwards' });
  }));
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
    return piece.animate([
      { transform: `translate3d(0, -10vh, 0) rotate(${between(0, 360)}deg) rotateX(0deg)` },
      { transform: `translate3d(${sway}vw, 50vh, 0) rotate(${spin / 2}deg) rotateX(${tumble / 2}deg)`, offset: 0.5 },
      { transform: `translate3d(${drift}vw, 112vh, 0) rotate(${spin}deg) rotateX(${tumble}deg)` }
    ], { duration: between(2200, 3800), delay: delay + between(0, 1300), easing: 'cubic-bezier(0.3, 0.1, 0.7, 0.9)', fill: 'backwards' });
  }));
}
