import { randomSeed } from './random.ts';
import { newGame, reducer } from './reducer.ts';
import { COLUMNS, TWO, findGap, getStatus } from './rules.ts';
import type { GameAction, GameState } from './types.ts';

export interface GameEvents {
  onGameStarted?: () => void;
  onGameWon?: (round: number) => void;
  onGameLost?: () => void;
}

export interface GameStore {
  getState: () => GameState;
  subscribe: (listener: () => void) => () => void;
  newGame: (seed?: number) => void;
  newRound: () => void;
  /** Moves the card to the gap if the rules allow it. Returns whether it moved. */
  move: (from: number, to: number) => boolean;
  /** Moves the card to the first gap it fits. Returns whether it moved. */
  autoMove: (from: number) => boolean;
  undo: () => void;
  /** Replaces the whole game, for tests and debugging. Derived fields are recomputed. */
  load: (state: GameState) => void;
}

/**
 * Holds the game outside React so that the events fire exactly once per
 * transition, from the action that caused it, and not from a rendering effect.
 */
export function createGameStore(events: GameEvents = {}, seed: number = randomSeed()): GameStore {
  let state = newGame(seed);
  const listeners = new Set<() => void>();

  function dispatch(action: GameAction): boolean {
    const previous = state;
    state = reducer(state, action);
    if (state === previous) {
      return false;
    }
    const status = getStatus(state);
    if (action.type === 'newGame') {
      events.onGameStarted?.();
    } else if (status !== getStatus(previous) && action.type !== 'load') {
      if (status === 'won') {
        events.onGameWon?.(state.round);
      } else if (status === 'lost') {
        events.onGameLost?.();
      }
    }
    listeners.forEach((listener) => listener());
    return true;
  }

  events.onGameStarted?.();

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    newGame: (seed = randomSeed()) => void dispatch({ type: 'newGame', seed }),
    newRound: () => void dispatch({ type: 'newRound' }),
    move: (from, to) => dispatch({ type: 'move', from, to }),
    autoMove: (from) => {
      const card = state.deck[from];
      // A two in the first column is where it belongs; sending it to another row would only cost a move.
      const home = card?.value === TWO && from % COLUMNS === 0;
      const to = card && !home ? findGap(state.deck, card) : -1;
      return to !== -1 && dispatch({ type: 'move', from, to });
    },
    undo: () => void dispatch({ type: 'undo' }),
    load: (next) => void dispatch({ type: 'load', state: next })
  };
}
