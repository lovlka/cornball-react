// Screenshots the game, starting the dev server if none is running.
//
//   npm run screenshot -- [--out file.png] [--seed n] [--size 1280x800] [--lang sv-SE]
//                         [--board solved|oneMoveFromWin|oneMoveFromRow|oneMoveFromStuck] [--round n]
//                         [--eval "js run in the page before the shot"] [--wait ms]
//                         [--drag "s3 120 40"]  picks the card up and holds it dx,dy px away
//
// `--eval` has `cornball` (see src/debug.ts) in scope, e.g. --eval "cornball.store.autoMove(12)".
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { boards } from '../src/game/fixtures.ts';

const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screenshot.png' },
    seed: { type: 'string', default: '1' },
    size: { type: 'string', default: '1280x800' },
    lang: { type: 'string', default: 'en-US' },
    board: { type: 'string' },
    round: { type: 'string' },
    eval: { type: 'string' },
    drag: { type: 'string' },
    wait: { type: 'string', default: '400' },
    url: { type: 'string' }
  }
});

const server = values.url ? undefined : await createServer({ server: { port: 0 }, logLevel: 'silent' }).then((s) => s.listen());
const base = values.url ?? server!.resolvedUrls!.local[0]!;
const [width, height] = values.size.split('x').map(Number) as [number, number];

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height }, locale: values.lang, deviceScaleFactor: 2 });
  page.on('pageerror', (error) => console.error('page error:', error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      console.error('console error:', message.text());
    }
  });
  await page.goto(`${base}?debug&seed=${values.seed}`);
  await page.locator('#deck:not(.loading)').waitFor();
  if (values.board) {
    const board = boards[values.board as keyof typeof boards];
    await page.evaluate((text) => (window as unknown as { cornball: { setBoard: (text: string) => void } }).cornball.setBoard(text), board);
  }
  if (values.round) {
    await page.evaluate((round) => (window as unknown as { cornball: { setRound: (round: number) => void } }).cornball.setRound(round), Number(values.round));
  }
  if (values.eval) {
    await page.evaluate(values.eval);
  }
  if (values.drag) {
    const [id, dx, dy] = values.drag.split(/\s+/) as [string, string, string];
    await page.waitForFunction(() => document.getAnimations().length === 0);
    const box = (await page.locator(`[data-card="${id}"]`).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + Number(dx), y + Number(dy), { steps: 6 });
  }
  await page.waitForTimeout(Number(values.wait));
  await page.screenshot({ path: values.out });
  console.log(await page.evaluate(() => (window as unknown as { cornball: { print: () => string } }).cornball.print()));
  console.log(`\n${values.out}`);
} finally {
  await browser.close();
  await server?.close();
}
