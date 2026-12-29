import { FormattedMessage, useIntl } from 'react-intl';
import { useGame, useGameStore } from '../game/context';
import { Modal } from './modal';
import { Summary } from './summary';

export function RoundOver() {
  const intl = useIntl();
  const store = useGameStore();
  const { round } = useGame();

  return (
    <Modal title={intl.formatMessage({ id: 'roundover.title' }, { round })} onClose={store.newRound} size="small" closeButton={false}>
      <article>
        <p><FormattedMessage id="roundover.description" /></p>
        <Summary />
        <div className="actions">
          <button type="button" className="primary" data-autofocus onClick={store.newRound}>
            <FormattedMessage id="game.nextround" />
          </button>
        </div>
      </article>
    </Modal>
  );
}
