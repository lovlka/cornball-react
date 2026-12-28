import { shufflePositions } from './random.ts';
import { COLUMNS, ROWS, SUITS, evaluate, getStatus, isLegalMove } from './rules.ts';
import type { Card, GameAction, GameState, Move } from './types.ts';

export const ROUNDS = 5;

function createDeck(): Card[] {
  return SUITS.slice(0, ROWS).flatMap((suit) =>
    Array.from({ length: COLUMNS }, (_, i) => ({ id: `${suit}${i + 1}`, suit, value: i + 1, roundPlaced: null })));
}

function swap(deck: readonly Card[], { from, to }: Move): Card[] {
  const result = [...deck];
  [result[from], result[to]] = [result[to]!, result[from]!];
  return result;
}

export function newGame(seed: number): GameState {
  const cards = createDeck();
  const [deck, rng] = shufflePositions(cards, cards.map((_, index) => index), seed);
  return evaluate({ seed, rng, deck, round: 1, rounds: ROUNDS, moves: 0, score: 0, placed: 0, locked: 0, undo: null });
}

export function reducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'newGame':
      return newGame(action.seed);

    case 'newRound': {
      if (getStatus(state) !== 'roundOver') {
        return state;
      }
      // Placed cards stay; everything else, gaps included, is dealt again.
      const loose = state.deck.flatMap((card, index) => (card.roundPlaced === null ? [index] : []));
      const [deck, rng] = shufflePositions(state.deck, loose, state.rng);
      return evaluate({ ...state, deck, rng, round: state.round + 1, undo: null });
    }

    case 'move': {
      const move = { from: action.from, to: action.to };
      if (getStatus(state) !== 'playing' || !isLegalMove(state.deck, move)) {
        return state;
      }
      return evaluate({ ...state, deck: swap(state.deck, move), moves: state.moves + 1, undo: move });
    }

    case 'undo':
      if (!state.undo) {
        return state;
      }
      // An undo costs a move, just like the move it takes back.
      return evaluate({ ...state, deck: swap(state.deck, state.undo), moves: state.moves + 1, undo: null });

    case 'load':
      return evaluate(action.state);
  }
}
