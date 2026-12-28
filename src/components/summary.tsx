import { FormattedMessage } from 'react-intl';
import { useGame } from '../game/context';

export function Summary() {
  const { score, moves } = useGame();

  return (
    <>
      <p className="score">
        <FormattedMessage id="summary.score" values={{ score }} />
      </p>
      <p className="moves">
        <FormattedMessage id="summary.moves" values={{ moves }} />
      </p>
    </>
  );
}
