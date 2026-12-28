import { describe, expect, it } from 'vitest';
import { boards, gameFrom } from './fixtures.ts';
import { newGame, reducer } from './reducer.ts';
import { getStatus, isGap, legalMoves } from './rules.ts';
import { formatBoard, parseBoard } from './text.ts';

describe('newGame', () => {
  it('deals 48 cards and four gaps', () => {
    const { deck } = newGame(42);
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map((card) => card.id)).size).toBe(52);
    expect(deck.filter(isGap)).toHaveLength(4);
  });

  it('deals the same game for the same seed', () => {
    expect(formatBoard(newGame(42).deck)).toBe(formatBoard(newGame(42).deck));
    expect(formatBoard(newGame(42).deck)).not.toBe(formatBoard(newGame(43).deck));
  });

  it('keeps dealing seed 1 the way it always has', () => {
    // Seeds are shared in bug reports and used by the e2e tests: changing the shuffle breaks them.
    expect(formatBoard(newGame(1).deck)).toMatchInlineSnapshot(`
      "Qs 6c Js Jh 5c 6d Qc 3c 7h 4d Td Ts 2c
      9d Qh 4h Jc 8d 9h 2s 5h 2d 7c Kd 5d 8h
      9s 4s Kh 2h Jd Qd Ks 9c 3h 5s __ Th 3s
      6h 8s 7s 4c 6s Kc 3d __ 8c Tc __ __ 7d"
    `);
  });
});

describe('move', () => {
  it('swaps the card and the gap, counts the move and remembers it for undo', () => {
    const state = gameFrom(boards.oneMoveFromWin);
    const next = reducer(state, { type: 'move', from: 51, to: 50 });
    expect(next.deck[50]!.id).toBe('c13');
    expect(next.deck[51]!.value).toBe(1);
    expect(next.moves).toBe(1);
    expect(next.undo).toEqual({ from: 51, to: 50 });
    expect(getStatus(next)).toBe('won');
  });

  it('ignores a move the rules do not allow', () => {
    const state = gameFrom(boards.oneMoveFromWin);
    expect(reducer(state, { type: 'move', from: 49, to: 50 })).toBe(state);
    expect(reducer(state, { type: 'move', from: 50, to: 51 })).toBe(state);
    expect(reducer(state, { type: 'move', from: 51, to: 12 })).toBe(state);
  });
});

describe('undo', () => {
  it('takes the move back at the cost of another move, once', () => {
    const state = gameFrom(boards.oneMoveFromStuck);
    const [move] = legalMoves(state.deck);
    const moved = reducer(state, { type: 'move', ...move! });
    const undone = reducer(moved, { type: 'undo' });
    expect(formatBoard(undone.deck)).toBe(formatBoard(state.deck));
    expect(undone.moves).toBe(2);
    expect(undone.undo).toBeNull();
    expect(reducer(undone, { type: 'undo' })).toBe(undone);
  });
});

describe('newRound', () => {
  const stuck = reducer(gameFrom(boards.oneMoveFromStuck), { type: 'move', from: 12, to: 1 });

  it('is only possible when the round is over', () => {
    expect(getStatus(stuck)).toBe('roundOver');
    const playing = gameFrom(boards.oneMoveFromStuck);
    expect(reducer(playing, { type: 'newRound' })).toBe(playing);
  });

  it('reshuffles the cards that are not placed and leaves the rest', () => {
    const next = reducer(stuck, { type: 'newRound' });
    expect(next.round).toBe(2);
    expect(next.undo).toBeNull();
    stuck.deck.forEach((card, index) => {
      if (card.roundPlaced !== null) {
        expect(next.deck[index]!.id).toBe(card.id);
      }
    });
    expect(formatBoard(next.deck)).not.toBe(formatBoard(stuck.deck));
    expect(next.score).toBeLessThan(stuck.score);
  });

  it('is reproducible from the seed', () => {
    expect(formatBoard(reducer(stuck, { type: 'newRound' }).deck)).toBe(formatBoard(reducer(stuck, { type: 'newRound' }).deck));
  });
});

describe('board notation', () => {
  it('round-trips', () => {
    const { deck } = newGame(7);
    expect(formatBoard(parseBoard(formatBoard(deck)))).toBe(formatBoard(deck));
  });

  it('rejects boards that are not a full deck', () => {
    expect(() => parseBoard('2h 3h')).toThrow('52 distinct slots');
    expect(() => parseBoard(boards.solved.replace('3h', '1h'))).toThrow('Unknown card');
  });
});
