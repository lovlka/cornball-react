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

/** A deal with nothing to move would cost the player a round for nothing, so those are dealt again. */
const DEAL_ATTEMPTS = 100;

function deal(state: GameState, positions: readonly number[]): GameState {
  let dealt = state;
  for (let attempt = 0; attempt < DEAL_ATTEMPTS; attempt += 1) {
    const [deck, rng] = shufflePositions(state.deck, positions, dealt.rng);
    dealt = evaluate({ ...state, deck, rng });
    const status = getStatus(dealt);
    if (status === 'playing' || status === 'won') {
      break;
    }
  }
  return dealt;
}

export function newGame(seed: number): GameState {
  const deck = createDeck();
  return deal({ seed, rng: seed, deck, round: 1, rounds: ROUNDS, moves: 0, score: 0, placed: 0, locked: 0, undo: null, before: null }, deck.map((_, index) => index));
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
      return deal({ ...state, round: state.round + 1, undo: null, before: null }, loose);
    }

    case 'move': {
      const move = { from: action.from, to: action.to };
      if (getStatus(state) !== 'playing' || !isLegalMove(state.deck, move)) {
        return state;
      }
      return evaluate({ ...state, deck: swap(state.deck, move), moves: state.moves + 1, undo: move, before: state.deck });
    }

    case 'undo':
      if (!state.before) {
        return state;
      }
      // An undo costs a move, just like the move it takes back.
      return evaluate({ ...state, deck: state.before, moves: state.moves + 1, undo: null, before: null });

    case 'load':
      return evaluate(action.state);
  }
}
