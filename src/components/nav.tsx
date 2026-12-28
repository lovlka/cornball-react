import { Suspense, use } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import type { HighScore } from '../backend';
import { useGame, useGameStore } from '../game/context';
import { Icon, type IconName } from './icon';

export type Dialog = 'highscore' | 'statistics' | 'about';

interface ItemProps {
  id: Exclude<IconName, 'close'>;
  action: () => void;
  disabled?: boolean;
}

function NavItem({ id, action, disabled }: ItemProps) {
  const title = useIntl().formatMessage({ id: `nav.${id}` });

  return (
    <li>
      <button type="button" title={title} aria-label={title} onClick={action} disabled={disabled}>
        <Icon name={id} />
      </button>
    </li>
  );
}

function GameStatus() {
  const { moves, round, rounds, score } = useGame();

  return (
    <section className="score">
      <span><FormattedMessage id="game.round" values={{ round, rounds }} /></span>
      <span><FormattedMessage id="game.score" values={{ score }} /></span>
      <span><FormattedMessage id="game.moves" values={{ moves }} /></span>
    </section>
  );
}

function TopScore({ topScore }: { topScore: Promise<HighScore | undefined> }) {
  const intl = useIntl();
  const top = use(topScore);
  if (!top) {
    return null;
  }
  const { name, score, date } = top;
  const month = intl.formatDate(new Date(date), { month: 'long' });

  return (
    <section className="highscore">
      <FormattedMessage id="game.highscore" values={{ month, name, score }} />
    </section>
  );
}

interface Props {
  topScore: Promise<HighScore | undefined>;
  onOpen: (dialog: Dialog) => void;
}

export function Nav({ topScore, onOpen }: Props) {
  const store = useGameStore();
  const { undo } = useGame();

  return (
    <nav>
      <ul>
        <NavItem id="newgame" action={() => store.newGame()} />
        <NavItem id="undomove" action={store.undo} disabled={!undo} />
        <NavItem id="highscore" action={() => onOpen('highscore')} />
        <NavItem id="statistics" action={() => onOpen('statistics')} />
        <NavItem id="about" action={() => onOpen('about')} />
      </ul>
      <GameStatus />
      <Suspense>
        <TopScore topScore={topScore} />
      </Suspense>
    </nav>
  );
}
