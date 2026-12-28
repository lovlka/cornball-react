import { COLUMNS, isGap } from './rules.ts';
import type { Card, GameState } from './types.ts';

const SUIT = { h: '♥', s: '♠', d: '♦', c: '♣' } as const;
const FACE: Record<number, string> = { 10: 'T', 11: 'J', 12: 'Q', 13: 'K' };

function cell(card: Card): string {
  return isGap(card) ? ' __' : ` ${FACE[card.value] ?? card.value}${card.suit}`;
}

/**
 * The board as text, one row per line, e.g. " 2h 3h __ Kd ...". Gaps are "__".
 * `parseBoard` reads the same format back, so a position can be written by hand in a test.
 */
export function formatBoard(deck: readonly Card[]): string {
  const rows: string[] = [];
  for (let i = 0; i < deck.length; i += COLUMNS) {
    rows.push(deck.slice(i, i + COLUMNS).map(cell).join('').trimStart());
  }
  return rows.join('\n');
}

export function formatCard(card: Card): string {
  return isGap(card) ? 'gap' : `${FACE[card.value] ?? card.value}${SUIT[card.suit]}`;
}

/** Reads `formatBoard` output. The gaps get the four aces in the order they appear. */
export function parseBoard(text: string): Card[] {
  const values: Record<string, number> = { T: 10, J: 11, Q: 12, K: 13 };
  const aces = ['h1', 's1', 'd1', 'c1'];
  const deck = text.trim().split(/\s+/).map((token): Card => {
    if (token === '__') {
      const id = aces.shift();
      if (!id) {
        throw new Error('A board has exactly four gaps');
      }
      return { id, suit: id[0] as Card['suit'], value: 1, roundPlaced: null };
    }
    const match = /^([2-9TJQK])([hsdc])$/.exec(token);
    if (!match) {
      throw new Error(`Unknown card "${token}"`);
    }
    const value = values[match[1]!] ?? Number(match[1]);
    const suit = match[2] as Card['suit'];
    return { id: `${suit}${value}`, suit, value, roundPlaced: null };
  });
  if (deck.length !== 52 || new Set(deck.map((card) => card.id)).size !== 52) {
    throw new Error('A board is 52 distinct slots: 48 cards and four gaps');
  }
  return deck;
}

export function formatState(state: GameState): string {
  const { seed, round, rounds, score, moves, placed, locked } = state;
  return `${formatBoard(state.deck)}\nseed ${seed} · round ${round}/${rounds} · score ${score} · moves ${moves} · placed ${placed} · locked ${locked}`;
}
