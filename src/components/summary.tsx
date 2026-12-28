import { useEffect, useState } from 'react';
import { FormattedMessage } from 'react-intl';
import { useGame } from '../game/context';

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

/** The score and the number of moves. With `countUp` the score is counted up, for the end of a won game. */
export function Summary({ countUp = false }: { countUp?: boolean }) {
  const { score, moves } = useGame();
  const shown = useCountUp(score, countUp);

  return (
    <>
      <p className="score">
        <FormattedMessage id="summary.score" values={{ score: shown }} />
      </p>
      <p className="moves">
        <FormattedMessage id="summary.moves" values={{ moves }} />
      </p>
    </>
  );
}
