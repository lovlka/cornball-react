import { describe, expect, it } from 'vitest';
import { createLocalBackend } from './local';
import { addMonths, currentPeriod, today } from './period';

describe('periods', () => {
  it('steps across year boundaries', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });

  it('files a score under its UTC month', () => {
    expect(currentPeriod(new Date('2026-12-31T23:30:00Z'))).toBe('2026-12');
  });
});

describe('local backend', () => {
  it('keeps the ten best scores, best first', async () => {
    const backend = createLocalBackend();
    for (let score = 1; score <= 12; score += 1) {
      await backend.saveHighScore({ name: `player ${score}`, score: score * 100, date: today(), period: currentPeriod() }, `id ${score}`);
    }
    const scores = await backend.highScores(currentPeriod());
    expect(scores.map((item) => item.score)).toEqual([1200, 1100, 1000, 900, 800, 700, 600, 500, 400, 300]);
    expect(await backend.allTimeHigh()).toEqual(scores);
    expect(await backend.highScores(addMonths(currentPeriod(), -1))).toEqual([]);
  });

  it('counts statistics', async () => {
    const backend = createLocalBackend();
    await backend.increment('gamesStarted');
    await backend.increment('gamesStarted');
    await backend.increment('gamesLost');
    expect(await backend.statistics()).toEqual([{ name: 'gamesStarted', value: 2 }, { name: 'gamesLost', value: 1 }]);
  });
});
