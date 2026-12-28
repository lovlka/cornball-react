export interface HighScore {
  name: string;
  score: number;
  /** YYYY-MM-DD */
  date: string;
  /** YYYY-MM */
  period: string;
}

export interface Statistic {
  /** gamesStarted, gamesLost or gamesWonRound1..5 */
  name: string;
  value: number;
}

export interface Backend {
  /** The ten best scores of a month, best first. */
  highScores: (period: string) => Promise<HighScore[]>;
  allTimeHigh: () => Promise<HighScore[]>;
  saveHighScore: (name: string, score: number) => Promise<void>;
  statistics: () => Promise<Statistic[]>;
  increment: (name: string) => Promise<void>;
}
