import { ROWS } from '../game/rules';

/** Between one row and the next, and between one card and the next, when a won board is run through. */
export const FINALE_ROW_MS = 380;
export const FINALE_CARD_MS = 28;
/** When the last row has been run through and the wave starts (see `.won .card` in deck.css). */
export const FINALE_WAVE_MS = ROWS * FINALE_ROW_MS + 300;
/** How long the cards get to celebrate before the win dialog covers them: the rows, then the wave. */
export const CELEBRATION_MS = FINALE_WAVE_MS + 1300;
