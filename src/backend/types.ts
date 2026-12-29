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
  /** Saving again under the same id must not give a second entry. */
  saveHighScore: (entry: HighScore, id: string) => Promise<void>;
  statistics: () => Promise<Statistic[]>;
  increment: (name: string) => Promise<void>;
}
