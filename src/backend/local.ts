import { currentPeriod, today } from './period';
import type { Backend, HighScore, Statistic } from './types';

interface Data {
  highscore: HighScore[];
  statistics: Record<string, number>;
}

const KEY = 'cornball.backend';

function byScore(a: HighScore, b: HighScore): number {
  return b.score - a.score;
}

/**
 * Stand-in for Firestore that keeps everything in the browser. Used when no
 * Firebase project is configured, so development never writes to production.
 */
export function createLocalBackend(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): Backend {
  function read(): Data {
    const data = JSON.parse(storage.getItem(KEY) ?? '{}') as Partial<Data>;
    return { highscore: data.highscore ?? [], statistics: data.statistics ?? {} };
  }
  function write(data: Data): void {
    storage.setItem(KEY, JSON.stringify(data));
  }

  return {
    highScores: (period) => Promise.resolve(read().highscore.filter((item) => item.period === period).sort(byScore).slice(0, 10)),
    allTimeHigh: () => Promise.resolve(read().highscore.sort(byScore).slice(0, 10)),
    saveHighScore: (name, score) => {
      const data = read();
      data.highscore.push({ name, score, date: today(), period: currentPeriod() });
      write(data);
      return Promise.resolve();
    },
    statistics: () => Promise.resolve(Object.entries(read().statistics).map(([name, value]): Statistic => ({ name, value }))),
    increment: (name) => {
      const data = read();
      data.statistics[name] = (data.statistics[name] ?? 0) + 1;
      write(data);
      return Promise.resolve();
    }
  };
}
