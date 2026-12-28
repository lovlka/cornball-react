import type { IntlShape } from 'react-intl';

/** The score as text, with a real minus sign when it is below zero. */
export function formatScore(intl: IntlShape, score: number): string {
  return intl.formatNumber(score).replace('-', '\u2212');
}
