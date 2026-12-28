import { FormattedMessage, useIntl } from 'react-intl';
import { Modal } from './modal';

export function About({ onClose }: { onClose: () => void }) {
  const intl = useIntl();

  return (
    <Modal title={intl.formatMessage({ id: 'about.title' })} onClose={onClose}>
      <article>
        <p><FormattedMessage id="about.info" /></p>
        <p><FormattedMessage id="about.help" /></p>
        <p><FormattedMessage id="about.contact" /></p>
      </article>
    </Modal>
  );
}
