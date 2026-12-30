import { newGame } from './reducer.ts';
import { evaluate } from './rules.ts';
import { parseBoard } from './text.ts';
import type { GameState } from './types.ts';

/** Positions for tests, written in the `formatBoard` notation. */
export const boards = {
  /** Mid-game: twos can go to the first gap, the three of spades (slot 25) to slot 14, the king of diamonds to slot 37. */
  open: `
    __ 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh 2h
    2s __ 4s 5s 6s 7s 8s 9s Ts Js Qs Ks 3s
    2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd __ __
    Kd 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kc 2c`,
  /** Everything in place. */
  solved: `
    2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh __
    2s 3s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks __
    2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kd __
    2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kc __`,
  /** One move from winning: the king of clubs goes into the gap before it. */
  oneMoveFromWin: `
    2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh __
    2s 3s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks __
    2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kd __
    2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc __ Kc`,
  /** One move from a finished row: the king of hearts goes into the gap before it, and the game goes on. */
  oneMoveFromRow: `
    2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh __ Kh
    2s 3s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks __
    2d 3d __ 5d 6d 7d 8d 9d Td Jd Qd Kc 4d
    2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kd __`,
  /** One move from a finished row that also ends the round: with the king of hearts home, every gap sits behind a king. */
  oneMoveFromRowAndStuck: `
    2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh __ Kh
    2s 3s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks __
    2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kc __
    2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kd __`,
  /** One move from a dead end: once the three of hearts is home, every gap sits behind a king or a gap. */
  oneMoveFromStuck: `
    2h __ 4h 5h 6h 7h 8h 9h Th Jh Qh Kd 3h
    2s 3s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks __
    2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kh __
    2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc Kc __`
} as const;

export function gameFrom(board: string, overrides: Partial<GameState> = {}): GameState {
  return evaluate({ ...newGame(1), deck: parseBoard(board), ...overrides });
}
