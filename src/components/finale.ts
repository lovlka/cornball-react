import { ROWS } from '../game/rules';

/** Between one row and the next, and between one card and the next, when a won board is run through. */
export const FINALE_ROW_MS = 380;
export const FINALE_CARD_MS = 28;
/** When the last row has been run through and the wave starts (see `.won .card` in deck.css). */
export const FINALE_WAVE_MS = ROWS * FINALE_ROW_MS + 300;
/** How long the table gets to celebrate before the win dialog covers it: the rows, then the wave, the hat and the straw. */
export const CELEBRATION_MS = FINALE_WAVE_MS + 1700;
/** When the glint along a finished row reaches its king, counted from the move that finished it. */
export const ROW_DONE_MS = 250 + 11 * 40 + 120;
/** When a finished row has had its glint and the hat has nodded: a dialog that the same move brings up waits this long. */
export const ROW_CELEBRATION_MS = ROW_DONE_MS + 700;
