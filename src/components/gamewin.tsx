import { Suspense, use, useState, type SyntheticEvent } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { backend, type HighScore } from '../backend';
import { currentPeriod } from '../backend/period';
import { useGame, useGameStore } from '../game/context';
import { Loader } from './loader';
import { Modal } from './modal';
import { Summary } from './summary';

/** A score makes the list while the month has fewer than ten, or when it beats one of them. */
function qualifies(score: number, highScores: HighScore[]): boolean {
  return highScores.length < 10 || highScores.some((item) => score > item.score);
}

/** How long to wait for the list before asking for a name anyway. */
const PATIENCE_MS = 4000;

/** The best of the month, or undefined when the list cannot be reached. */
function loadHighScores(): Promise<HighScore[] | undefined> {
  return Promise.race([
    backend.highScores(currentPeriod()).catch(() => undefined),
    new Promise<undefined>((resolve) => setTimeout(resolve, PATIENCE_MS))
  ]);
}

function Result({ highScores, onSaved }: { highScores: Promise<HighScore[] | undefined>; onSaved: () => void }) {
  const intl = useIntl();
  const store = useGameStore();
  const { score } = useGame();
  const [name, setName] = useState('');

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void backend.saveHighScore(name.trim(), score).then((sent) => sent && onSaved());
    store.newGame();
  };

  const list = use(highScores);
  if (list && !qualifies(score, list)) {
    return (
      <>
        <p><FormattedMessage id="gamewin.nohighscore" /></p>
        <div className="actions">
          <button type="button" className="primary" onClick={() => store.newGame()}>
            <FormattedMessage id="game.playagain" />
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <p><FormattedMessage id={list ? 'gamewin.highscore' : 'gamewin.unavailable'} /></p>
      <form onSubmit={submit}>
        <input
          type="text"
          name="name"
          autoFocus
          required
          maxLength={30}
          autoComplete="nickname"
          placeholder={intl.formatMessage({ id: 'gamewin.placeholder' })}
          aria-label={intl.formatMessage({ id: 'gamewin.placeholder' })}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" className="primary"><FormattedMessage id="gamewin.submit" /></button>
      </form>
    </>
  );
}

export function GameWin({ onSaved }: { onSaved: () => void }) {
  const intl = useIntl();
  const store = useGameStore();
  const [highScores] = useState(loadHighScores);

  return (
    <Modal title={intl.formatMessage({ id: 'gamewin.title' })} onClose={() => store.newGame()} size="small" closeButton={false}>
      <article>
        <p><FormattedMessage id="gamewin.description" /></p>
        <Summary countUp />
        <Suspense fallback={<Loader />}>
          <Result highScores={highScores} onSaved={onSaved} />
        </Suspense>
      </article>
    </Modal>
  );
}
