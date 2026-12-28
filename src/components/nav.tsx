import { Suspense, use, useSyncExternalStore } from 'react';
import { FormattedMessage, FormattedNumber, useIntl } from 'react-intl';
import type { HighScore } from '../backend';
import { useGame, useGameStore } from '../game/context';
import { isMuted, onMutedChange, setMuted } from '../sound';
import { Hat } from './hat';
import { Icon, type IconName } from './icon';

export type Dialog = 'highscore' | 'statistics' | 'about';

interface ItemProps {
  id: Exclude<IconName, 'close' | 'sound' | 'muted'>;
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

function SoundToggle() {
  const muted = useSyncExternalStore(onMutedChange, isMuted);
  const title = useIntl().formatMessage({ id: muted ? 'nav.unmute' : 'nav.mute' });

  return (
    <li>
      <button type="button" title={title} aria-label={title} aria-pressed={!muted} onClick={() => setMuted(!muted)}>
        <Icon name={muted ? 'muted' : 'sound'} />
      </button>
    </li>
  );
}

function GameStatus() {
  const { moves, round, rounds, score } = useGame();

  return (
    <dl className="status">
      <div>
        <dt><FormattedMessage id="game.round" /></dt>
        <dd><FormattedMessage id="game.roundof" values={{ round, rounds }} /></dd>
      </div>
      <div className="score">
        <dt><FormattedMessage id="game.score" /></dt>
        <dd key={score}><FormattedNumber value={score} /></dd>
      </div>
      <div>
        <dt><FormattedMessage id="game.moves" /></dt>
        <dd><FormattedNumber value={moves} /></dd>
      </div>
    </dl>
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
    <p className="best">
      <Icon name="highscore" />
      <FormattedMessage id="game.highscore" values={{ month, name, score }} />
    </p>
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
      <Hat />
      <ul>
        <NavItem id="newgame" action={() => store.newGame()} />
        <NavItem id="undomove" action={store.undo} disabled={!undo} />
        <NavItem id="highscore" action={() => onOpen('highscore')} />
        <NavItem id="statistics" action={() => onOpen('statistics')} />
        <NavItem id="about" action={() => onOpen('about')} />
        <SoundToggle />
      </ul>
      <Suspense>
        <TopScore topScore={topScore} />
      </Suspense>
      <GameStatus />
    </nav>
  );
}
