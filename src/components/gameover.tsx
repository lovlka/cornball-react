import { FormattedMessage, useIntl } from 'react-intl';
import { useGameStore } from '../game/context';
import { Modal } from './modal';
import { Summary } from './summary';

export function GameOver() {
  const intl = useIntl();
  const store = useGameStore();
  const onNewGame = () => store.newGame();

  return (
    <Modal title={intl.formatMessage({ id: 'gameover.title' })} onClose={onNewGame} size="small" closeButton={false}>
      <article>
        <p><FormattedMessage id="gameover.description" /></p>
        <Summary />
        <div className="actions">
          <button type="button" className="primary" data-autofocus onClick={onNewGame}>
            <FormattedMessage id="game.playagain" />
          </button>
        </div>
      </article>
    </Modal>
  );
}
