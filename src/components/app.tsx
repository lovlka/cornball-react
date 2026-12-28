import { useEffect, useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { backend, type HighScore as Score } from '../backend';
import { currentPeriod } from '../backend/period';
import { useGame } from '../game/context';
import { getStatus } from '../game/rules';
import { About } from './about';
import { Board } from './board';
import { GameOver } from './gameover';
import { GameWin } from './gamewin';
import { HighScore } from './highscore';
import { Nav, type Dialog } from './nav';
import { RoundOver } from './roundover';
import { Statistics } from './statistics';

function loadTopScore(): Promise<Score | undefined> {
  return backend.highScores(currentPeriod()).then((scores) => scores[0], () => undefined);
}

/** How long the cards get to celebrate before the win dialog covers them. */
const CELEBRATION_MS = 1500;

function AfterCelebration({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, []);
  return ready ? children : null;
}

export function App() {
  const intl = useIntl();
  const status = getStatus(useGame());
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [topScore, setTopScore] = useState(loadTopScore);
  const close = () => setDialog(null);

  return (
    <main>
      <title>{intl.formatMessage({ id: 'main.title' })}</title>
      <Nav topScore={topScore} onOpen={setDialog} />
      <Board />
      {status === 'won' && <AfterCelebration><GameWin onSaved={() => setTopScore(loadTopScore())} /></AfterCelebration>}
      {status === 'lost' && <GameOver />}
      {status === 'roundOver' && <RoundOver />}
      {dialog === 'highscore' && <HighScore onClose={close} />}
      {dialog === 'statistics' && <Statistics onClose={close} />}
      {dialog === 'about' && <About onClose={close} />}
    </main>
  );
}
