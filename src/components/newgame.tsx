import { FormattedMessage, useIntl } from 'react-intl';
import { useGameStore } from '../game/context';
import { Modal } from './modal';

/** Asked before a game that is under way is replaced by a new one. */
export function NewGame({ onClose }: { onClose: () => void }) {
  const intl = useIntl();
  const store = useGameStore();
  const confirm = () => {
    onClose();
    store.newGame();
  };

  return (
    <Modal title={intl.formatMessage({ id: 'newgame.title' })} onClose={onClose} size="small" closeButton={false}>
      <article>
        <p><FormattedMessage id="newgame.description" /></p>
        <div className="actions">
          <button type="button" className="primary" data-autofocus onClick={confirm}>
            <FormattedMessage id="newgame.confirm" />
          </button>
          <button type="button" className="secondary" onClick={onClose}>
            <FormattedMessage id="newgame.cancel" />
          </button>
        </div>
      </article>
    </Modal>
  );
}
