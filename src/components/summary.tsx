import { useEffect, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useGame } from '../game/context';
import { CARDS } from '../game/rules';
import { formatScore } from './score';

const COUNT_MS = 1100;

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

/**
 * The score, how far the player got and the number of moves. With `countUp` the score is
 * counted up and the cards in place are left out, for the end of a won game.
 */
export function Summary({ countUp = false }: { countUp?: boolean }) {
  const intl = useIntl();
  const { score, moves, placed } = useGame();
  const shown = useCountUp(score, countUp);

  return (
    <>
      <p className="score">
        <FormattedMessage id="summary.score" values={{ score: formatScore(intl, shown) }} />
      </p>
      {!countUp && (
        <p className="placed">
          <FormattedMessage id="summary.placed" values={{ placed, total: CARDS }} />
        </p>
      )}
      <p className="moves">
        <FormattedMessage id="summary.moves" values={{ moves }} />
      </p>
    </>
  );
}
