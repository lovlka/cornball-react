import type { Card, GameState, GameStatus, Move, Suit } from './types.ts';

export const ROWS = 4;
export const COLUMNS = 13;
/** Cards on the board: the deck without its four aces. */
export const CARDS = 48;
export const ACE = 1;
export const TWO = 2;
export const DRESSED = 10;
export const KING = 13;
export const SUITS: readonly Suit[] = ['h', 's', 'd', 'c'];

export function isGap(card: Card): boolean {
  return card.value === ACE;
}

function column(index: number): number {
  return index % COLUMNS;
}

/** Whether the card belongs at this slot: twos in the first column, then value = column + 2. */
function isHomeSlot(card: Card, index: number): boolean {
  return card.value === column(index) + 2;
}

/**
 * Whether `card` may be moved to the gap at `gapIndex`: a two to a gap in the
 * first column, any other card to the gap right after its predecessor in suit.
 */
export function isCorrectGap(deck: readonly Card[], gapIndex: number, card: Card): boolean {
  if (column(gapIndex) === 0) {
    return card.value === TWO;
  }
  const previous = deck[gapIndex - 1]!;
  return card.value !== TWO && card.suit === previous.suit && card.value === previous.value + 1;
}

/** A gap behind a king or behind another gap can never be filled. */
export function isLockedGap(deck: readonly Card[], index: number): boolean {
  if (column(index) === 0 || !isGap(deck[index]!)) {
    return false;
  }
  const previous = deck[index - 1]!;
  return previous.value === ACE || previous.value === KING;
}

/**
 * Indexes of the cards that fit the gap. Twos already in the first column are left
 * out: moving one to another row is legal but pointless. Any other card that fits is
 * worth pointing out, also one that sits in the right column of the wrong row.
 */
export function findCards(deck: readonly Card[], gapIndex: number): number[] {
  const indexes: number[] = [];
  deck.forEach((card, index) => {
    const twoAtHome = card.value === TWO && column(index) === 0;
    if (!isGap(card) && isCorrectGap(deck, gapIndex, card) && !twoAtHome) {
      indexes.push(index);
    }
  });
  return indexes;
}

/** Index of the first gap the card may be moved to, or -1. */
export function findGap(deck: readonly Card[], card: Card): number {
  return deck.findIndex((gap, gapIndex) => isGap(gap) && isCorrectGap(deck, gapIndex, card));
}

export function isLegalMove(deck: readonly Card[], { from, to }: Move): boolean {
  const card = deck[from];
  const gap = deck[to];
  return !!card && !!gap && !isGap(card) && isGap(gap) && isCorrectGap(deck, to, card);
}

export function legalMoves(deck: readonly Card[]): Move[] {
  const moves: Move[] = [];
  deck.forEach((gap, to) => {
    if (isGap(gap)) {
      deck.forEach((card, from) => {
        if (!isGap(card) && isCorrectGap(deck, to, card)) {
          moves.push({ from, to });
        }
      });
    }
  });
  return moves;
}

/** A placed card is worth more the earlier it was placed; court cards and kings more still. */
export function getCardScore(value: number, roundPlaced: number, rounds: number): number {
  const factor = rounds - roundPlaced + 1;
  if (value === KING) {
    return factor * 60;
  }
  if (value >= DRESSED) {
    return factor * 40;
  }
  return factor * 20;
}

/**
 * Recomputes everything that follows from the layout: which cards are placed
 * (an unbroken run from the two at the start of a row), the locked gaps and the score.
 */
export function evaluate(state: GameState): GameState {
  const { round, rounds, moves } = state;
  let score = 0;
  let placed = 0;
  let locked = 0;
  let suit: Suit | null = null;

  const deck = state.deck.map((card, index) => {
    const first = column(index) === 0;
    const inRun = first ? card.value === TWO : suit === card.suit && card.value !== TWO && isHomeSlot(card, index);
    suit = inRun ? card.suit : null;

    if (isLockedGap(state.deck, index)) {
      locked += 1;
    }
    if (!inRun) {
      return card.roundPlaced === null ? card : { ...card, roundPlaced: null };
    }
    const roundPlaced = card.roundPlaced ?? round;
    score += getCardScore(card.value, roundPlaced, rounds);
    placed += 1;
    return card.roundPlaced === roundPlaced ? card : { ...card, roundPlaced };
  });

  score -= (round - 1) * 100;
  score -= moves * 5;

  return { ...state, deck, score, placed, locked };
}

/** How many cards are in place in each row, from the top: twelve is a finished row. */
export function placedInRows(deck: readonly Card[]): number[] {
  return Array.from({ length: ROWS }, (_, row) => deck.slice(row * COLUMNS, (row + 1) * COLUMNS).filter((card) => card.roundPlaced !== null).length);
}

export function getStatus({ locked, placed, round, rounds }: GameState): GameStatus {
  if (locked < ROWS) {
    return 'playing';
  }
  if (placed === CARDS) {
    return 'won';
  }
  return round < rounds ? 'roundOver' : 'lost';
}
