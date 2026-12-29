import { useEffect, useRef } from 'react';
import { useGame } from '../game/context';
import { getStatus } from '../game/rules';
import { still, useFinishedRow } from './celebrate';
import { FINALE_WAVE_MS, ROW_DONE_MS } from './finale';

/** The hat sits at this angle (see nav.css); its animations start and end there. */
const TILT = -6;

/**
 * The straw hat from the share image, redrawn as a mark that stays sharp at any size.
 * It follows the game: a nod when a row is finished, a throw in the air when the game is won.
 */
export function Hat() {
  const hat = useRef<SVGSVGElement>(null);
  const game = useGame();
  const won = getStatus(game) === 'won';

  useFinishedRow(game, () => {
    if (won || still()) {
      return;
    }
    hat.current?.animate([
      { rotate: `${TILT}deg`, translate: '0 0' },
      { rotate: '16deg', translate: '0 0.3rem', offset: 0.3 },
      { rotate: '-14deg', translate: '0 -0.15rem', offset: 0.6 },
      { rotate: '2deg', translate: '0 0', offset: 0.82 },
      { rotate: `${TILT}deg`, translate: '0 0' }
    ], { duration: 700, delay: ROW_DONE_MS, easing: 'ease-in-out', fill: 'backwards' });
  });

  useEffect(() => {
    if (!won || still()) {
      return;
    }
    // Up is off the screen, so the throw goes out over the table and comes back, one turn round.
    hat.current?.animate([
      { rotate: `${TILT}deg`, translate: '0 0', scale: 1, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
      { rotate: `${TILT + 200}deg`, translate: '3rem 7rem', scale: 2.6, offset: 0.5, easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)' },
      { rotate: `${TILT + 360}deg`, translate: '0 0', scale: 1, offset: 0.86 },
      { rotate: `${TILT + 360}deg`, translate: '0 0.25rem', scale: '1.12 0.88', offset: 0.92 },
      { rotate: `${TILT + 360}deg`, translate: '0 0', scale: 1 }
    ], { duration: 1500, delay: FINALE_WAVE_MS, fill: 'backwards' });
  }, [won]);

  return (
    <svg ref={hat} className="hat" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" aria-hidden="true">
      <g stroke="#8a4a1c" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
        <path fill="#f6c97f" d="M6 50c2-9 16-15 30-17l48 1c16 3 30 9 30 17 0 14-25 24-56 24S3 64 6 50Z" />
        <path fill="none" d="M10 46l-7-3M22 68l-5 7M52 74l-2 5M96 66l8 4M112 44l6-4" />
        <path fill="#f6c97f" d="M34 50c0-9 1-22 3-28 2-7 10-9 24-9s21 3 24 9c2 6 3 19 3 28-6 5-16 7-27 7s-21-2-27-7Z" />
        <path fill="#ef4135" d="M34 42c7 4 16 6 27 6s21-2 27-6v8c-6 5-16 7-27 7s-21-2-27-7Z" />
        <path fill="none" d="M46 20c6-2 12-1 16 2M70 27c3-1 6 0 8 2" />
      </g>
    </svg>
  );
}
