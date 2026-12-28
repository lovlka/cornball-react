export type Suit = 'h' | 's' | 'd' | 'c';

/**
 * A slot on the board. The four aces are never shown: they are the gaps,
 * so a "card" with value 1 is an empty slot that still has a suit and an id.
 */
export interface Card {
  /** Stable identity, e.g. "h12". Follows the card as it moves between slots. */
  id: string;
  suit: Suit;
  /** 1 (ace, rendered as a gap) to 13 (king). */
  value: number;
  /** The round in which the card ended up in its final place, or null when it is not there. */
  roundPlaced: number | null;
}

export interface Move {
  from: number;
  to: number;
}

export interface GameState {
  /** Seed the game was dealt from. The same seed always gives the same game. */
  seed: number;
  /** Random generator state, carried along so that reshuffles are reproducible too. */
  rng: number;
  /** 52 slots, row by row: index = row * COLUMNS + column. */
  deck: Card[];
  round: number;
  rounds: number;
  moves: number;
  score: number;
  /** Cards in their final place. */
  placed: number;
  /** Gaps that no card can ever be moved to: behind a king or behind another gap. */
  locked: number;
  /** The last move, if it can still be undone. */
  undo: Move | null;
  /** The deck as it was before that move, so that an undo also gives back the rounds the cards were placed in. */
  before: Card[] | null;
}

export type GameStatus = 'playing' | 'roundOver' | 'won' | 'lost';

export type GameAction =
  | { type: 'newGame'; seed: number }
  | { type: 'newRound' }
  | { type: 'move'; from: number; to: number }
  | { type: 'undo' }
  | { type: 'load'; state: GameState };
