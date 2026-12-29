import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Icon } from './icon';

interface Props {
  title: string;
  /** Called when the dialog is dismissed: the close button, Esc or the backdrop. */
  onClose: () => void;
  /** How wide the dialog may get: `small` for a message, `large` for two columns. */
  size?: 'small' | 'medium' | 'large';
  /** Leave the close button out where a button in the dialog already does what it would. */
  closeButton?: boolean;
  children: ReactNode;
}

export function Modal({ title, onClose, size = 'medium', closeButton = true, children }: Props) {
  const intl = useIntl();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // The dialog would focus its close button; the thing to do next is a better place to start.
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => dialog.close();
  }, []);

  return (
    // The browser closes the dialog on Esc by itself; `close` then tells the owner to unmount it.
    // A `close` that arrives while the dialog is open again is the echo of an effect clean-up
    // (StrictMode mounts twice) and must not dismiss anything.
    <dialog
      ref={ref}
      className={`modal ${size}`}
      aria-labelledby={titleId}
      onClose={(event) => {
        if (!event.currentTarget.open) {
          onClose();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-content">
        <h1 id={titleId}>{title}</h1>
        {closeButton && (
          <button type="button" className="close" onClick={onClose} aria-label={intl.formatMessage({ id: 'modal.close' })}>
            <Icon name="close" />
          </button>
        )}
        {children}
      </div>
    </dialog>
  );
}
