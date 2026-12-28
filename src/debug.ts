import { boards } from './game/fixtures';
import { legalMoves } from './game/rules';
import type { GameStore } from './game/store';
import { formatState, parseBoard } from './game/text';

/**
 * `window.cornball`, for driving the game from the console, Playwright or an
 * agent's browser tools. Available on the dev server and with `?debug` elsewhere.
 */
export function installDebug(store: GameStore): void {
  const api = {
    store,
    /** The board and the counters as text. */
    print: () => formatState(store.getState()),
    /** Every legal move as [from, to] slot indexes. */
    moves: () => legalMoves(store.getState().deck).map(({ from, to }) => [from, to]),
    /** Replaces the board with one written in the `print` format; gaps are "__". */
    setBoard: (text: string) => store.load({ ...store.getState(), deck: parseBoard(text), undo: null }),
    /** Jumps to a round, e.g. the last one to reach "game over" quickly. */
    setRound: (round: number) => store.load({ ...store.getState(), round })
  };
  Object.assign(window, { cornball: api });

  // `?board=oneMoveFromWin` opens on a prepared position (see fixtures.ts).
  const board = new URLSearchParams(location.search).get('board');
  if (board && board in boards) {
    api.setBoard(boards[board as keyof typeof boards]);
  }
}
