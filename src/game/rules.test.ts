import { describe, expect, it } from 'vitest';
import { boards, gameFrom } from './fixtures.ts';
import { findCards, findGap, getCardScore, getStatus, isCorrectGap, legalMoves, placedInRows } from './rules.ts';
import { parseBoard } from './text.ts';

const open = parseBoard(boards.open);
const at = (id: string) => open.findIndex((card) => card.id === id);

describe('isCorrectGap', () => {
  it('takes only twos in the first column', () => {
    expect(isCorrectGap(open, 0, open[at('h2')]!)).toBe(true);
    expect(isCorrectGap(open, 0, open[at('c2')]!)).toBe(true);
    expect(isCorrectGap(open, 0, open[at('h3')]!)).toBe(false);
  });

  it('takes the next card in suit after the card to the left', () => {
    expect(isCorrectGap(open, at('s2') + 1, open[at('s3')]!)).toBe(true);
    expect(isCorrectGap(open, at('s2') + 1, open[at('h3')]!)).toBe(false);
    expect(isCorrectGap(open, at('s2') + 1, open[at('s4')]!)).toBe(false);
  });

  it('takes nothing after a gap', () => {
    const afterGap = at('d12') + 2;
    expect(open.some((card) => card.value > 1 && isCorrectGap(open, afterGap, card))).toBe(false);
  });
});

describe('finding moves', () => {
  it('finds the first gap a card fits', () => {
    expect(findGap(open, open[at('s3')]!)).toBe(at('s2') + 1);
    expect(findGap(open, open[at('d13')]!)).toBe(at('d12') + 1);
    expect(findGap(open, open[at('c13')]!)).toBe(-1);
  });

  it('hints the cards that fit a gap, but not twos already in the first column', () => {
    expect(findCards(open, 0).map((index) => open[index]!.id)).toEqual(['h2', 'c2']);
    expect(findCards(open, at('s2') + 1).map((index) => open[index]!.id)).toEqual(['s3']);
    expect(findCards(open, at('d12') + 2)).toEqual([]);
  });

  it('hints a card that sits in the right column of the wrong row', () => {
    const deck = parseBoard(`
      2h __ 4h 5h 6h 7h 8h 9h Th Jh Qh Kh __
      2s 3h 4s 5s 6s 7s 8s 9s Ts Js Qs Ks __
      2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kd 3s
      2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kc __
    `);
    expect(findCards(deck, 1).map((index) => deck[index]!.id)).toEqual(['h3']);
  });

  it('lists every legal move, twos changing rows included', () => {
    const moves = legalMoves(open).map(({ from, to }) => `${open[from]!.id}>${to}`);
    expect(moves).toEqual(['h2>0', 's2>0', 'd2>0', 'c2>0', 's3>14', 'd13>37']);
  });
});

describe('evaluate', () => {
  it('counts a card as placed only in an unbroken run from the two', () => {
    const state = gameFrom(`
      2h 3h 4h 6h 5h 7h 8h 9h Th Jh Qh Kh __
      3s 2s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks __
      2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kd __
      2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kc __`);
    // Row 1 stops at the misplaced six; the seven after it is at home but cut off. Row 2 never starts.
    expect(state.placed).toBe(3 + 0 + 12 + 12);
    expect(state.deck[6]!.roundPlaced).toBeNull();
  });

  it('scores placed cards by rank and round, minus rounds and moves', () => {
    expect(getCardScore(9, 1, 5)).toBe(100);
    expect(getCardScore(10, 1, 5)).toBe(200);
    expect(getCardScore(13, 5, 5)).toBe(60);

    const perSuit = 8 * 100 + 3 * 200 + 300;
    expect(gameFrom(boards.solved).score).toBe(4 * perSuit);
    expect(gameFrom(boards.solved, { round: 3, moves: 10 }).score).toBe(4 * perSuit * 3 / 5 - 200 - 50);
  });

  it('keeps the round a card was first placed in, and forgets it when the card leaves', () => {
    const early = gameFrom(boards.oneMoveFromWin, { round: 1 });
    const later = gameFrom(boards.oneMoveFromWin, { ...early, round: 4 });
    expect(later.deck[0]!.roundPlaced).toBe(1);
    expect(later.deck[51]!.roundPlaced).toBeNull();
  });

  it('counts gaps behind a king or another gap as locked', () => {
    expect(gameFrom(boards.solved).locked).toBe(4);
    expect(gameFrom(boards.oneMoveFromWin).locked).toBe(3);
  });
});

describe('placedInRows', () => {
  it('counts the cards in place row by row', () => {
    expect(placedInRows(gameFrom(boards.open).deck)).toEqual([0, 1, 11, 0]);
    expect(placedInRows(gameFrom(boards.solved).deck)).toEqual([12, 12, 12, 12]);
  });
});

describe('getStatus', () => {
  it('is won when every gap is locked and every card placed', () => {
    expect(getStatus(gameFrom(boards.solved))).toBe('won');
    expect(getStatus(gameFrom(boards.oneMoveFromWin))).toBe('playing');
  });

  it('ends the round when stuck, and the game in the last round', () => {
    const stuck = boards.oneMoveFromStuck.replace('__ 4h', '3h 4h').replace('Kd 3h', 'Kd __');
    expect(getStatus(gameFrom(stuck))).toBe('roundOver');
    expect(getStatus(gameFrom(stuck, { round: 5 }))).toBe('lost');
  });
});
