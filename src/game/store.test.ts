import { describe, expect, it, vi } from 'vitest';
import { boards, gameFrom } from './fixtures.ts';
import { createGameStore } from './store.ts';

function setup() {
  const events = { onGameStarted: vi.fn(), onGameWon: vi.fn(), onGameLost: vi.fn() };
  const store = createGameStore(events, 1);
  return { store, events };
}

describe('game store', () => {
  it('reports a started game for the first deal and for every new game', () => {
    const { store, events } = setup();
    expect(events.onGameStarted).toHaveBeenCalledTimes(1);
    store.newGame();
    expect(events.onGameStarted).toHaveBeenCalledTimes(2);
  });

  it('does not auto-move a two that is already in the first column', () => {
    const { store } = setup();
    store.load(gameFrom(`
      2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh __
      __ 2s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks 3s
      2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kd __
      2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kc __
    `));
    expect(store.autoMove(0)).toBe(false);
    expect(store.move(0, 13)).toBe(true);
    store.undo();
    expect(store.autoMove(14)).toBe(true);
  });

  it('reports a win once, with the round it was won in', () => {
    const { store, events } = setup();
    store.load(gameFrom(boards.oneMoveFromWin, { round: 2 }));
    expect(store.autoMove(51)).toBe(true);
    expect(events.onGameWon).toHaveBeenCalledExactlyOnceWith(2);
    expect(events.onGameLost).not.toHaveBeenCalled();
  });

  it('reports a loss when the last round gets stuck, and nothing for an earlier round', () => {
    const { store, events } = setup();
    store.load(gameFrom(boards.oneMoveFromStuck, { round: 4 }));
    store.move(12, 1);
    expect(events.onGameLost).not.toHaveBeenCalled();

    store.load(gameFrom(boards.oneMoveFromStuck, { round: 5 }));
    store.move(12, 1);
    expect(events.onGameLost).toHaveBeenCalledTimes(1);
  });

  it('tells subscribers about changes, and not about refused moves', () => {
    const { store } = setup();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.load(gameFrom(boards.oneMoveFromWin));
    expect(store.move(49, 50)).toBe(false);
    expect(store.autoMove(0)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.newGame();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
