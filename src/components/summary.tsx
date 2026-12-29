import { useEffect, useState } from 'react';
import { FormattedMessage, FormattedNumber, useIntl } from 'react-intl';
import { useGame } from '../game/context';
import { CARDS, placedInRows } from '../game/rules';
import { formatScore } from './score';

const COUNT_MS = 1100;
/** The cards of a finished row: the two to the king. */
const ROW = 12;

/** Counts from zero up to `value`, slowing down towards the end. */
function useCountUp(value: number, enabled: boolean): number {
  const still = !enabled || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) {
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_MS);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [still, value]);
  return still ? value : shown;
}

/** The board in small: one pip per card, filled where the card is in place. The figures say the same in words. */
function Rows({ rows }: { rows: number[] }) {
  return (
    <div className="rows" aria-hidden="true">
      {rows.map((placed, row) => Array.from({ length: ROW }, (_, column) => (
        <span key={`${row}-${column}`} className={column < placed ? 'in' : undefined} />
      )))}
    </div>
  );
}

/**
 * The score, how far the player got and the number of moves. With `countUp` the score is
 * counted up, for the end of a won game.
 */
export function Summary({ countUp = false }: { countUp?: boolean }) {
  const intl = useIntl();
  const { deck, score, moves, placed } = useGame();
  const shown = useCountUp(score, countUp);

  return (
    <div className="summary">
      <dl>
        <div className="score">
          <dt><FormattedMessage id="game.score" /></dt>
          <dd>{formatScore(intl, shown)}</dd>
        </div>
        <div>
          <dt><FormattedMessage id="summary.placed" /></dt>
          <dd><FormattedMessage id="summary.count" values={{ placed, total: CARDS }} /></dd>
        </div>
        <div>
          <dt><FormattedMessage id="game.moves" /></dt>
          <dd><FormattedNumber value={moves} /></dd>
        </div>
      </dl>
      <Rows rows={placedInRows(deck)} />
    </div>
  );
}
