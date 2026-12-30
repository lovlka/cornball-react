import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boards } from '../src/game/fixtures.ts';

interface Cornball {
  print: () => string;
  setBoard: (text: string) => void;
  setRound: (round: number) => void;
}

/** Opens the game with a fixed deal and, optionally, a prepared position. */
async function open(page: Page, board?: string) {
  await page.goto('/?debug&seed=1');
  await expect(page.locator('#deck')).not.toHaveClass(/loading/);
  if (board) {
    await page.evaluate((text) => (window as unknown as { cornball: Cornball }).cornball.setBoard(text), board);
    // The cards fly to their new slots; measure nothing until they have landed.
    await page.waitForFunction(() => document.getAnimations().length === 0);
  }
}

function slotOf(page: Page, id: string): Promise<number> {
  return page.locator('#deck > *').evaluateAll((slots, id) => slots.findIndex((slot) => slot.getAttribute('data-card') === id), id);
}

async function drag(page: Page, from: Locator, to: Locator) {
  const start = (await from.boundingBox())!;
  const end = (await to.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 8 });
  await page.mouse.up();
}

/** The addresses the page asks for at Sentry and Google Analytics; none of the requests leave the machine. */
async function reports(page: Page): Promise<string[]> {
  const hosts: string[] = [];
  await page.route(/sentry|googletagmanager|google-analytics/, (route) => {
    hosts.push(new URL(route.request().url()).hostname);
    return route.abort();
  });
  return hosts;
}

test('reports no errors or visits from anywhere but the live site', async ({ page }) => {
  const hosts = await reports(page);
  await open(page);
  expect(hosts).toEqual([]);
});

test('reports errors and visits from the live site', async ({ page }) => {
  const hosts = await reports(page);
  // The page as it is served, without the game: only the scripts in its head are of interest.
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script type="module".*<\/script>/, '');
  await page.route('https://cornball.se/', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await page.route(/cornball\.se\/.+/, (route) => route.abort());
  await page.goto('https://cornball.se/');
  await expect.poll(() => hosts.sort()).toEqual(['js.sentry-cdn.com', 'www.googletagmanager.com']);
});

test('deals the same game for the same seed', async ({ page }) => {
  await open(page);
  await expect(page.locator('#deck .card')).toHaveCount(48);
  await expect(page.locator('#deck .gap')).toHaveCount(4);
  const board = await page.evaluate(() => (window as unknown as { cornball: Cornball }).cornball.print());
  expect(board).toContain('seed 1 · round 1/5 · score 0 · moves 0');
});

test('drags a card into the gap it fits', async ({ page }) => {
  await open(page, boards.open);
  const three = page.getByRole('button', { name: '3 of spades' });
  const gap = page.getByRole('button', { name: 'Gap, row 2, position 2' });

  const from = (await three.boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + 60, from.y + 60, { steps: 4 });
  await expect(three).toHaveClass(/dragging/);
  await expect(gap).toHaveClass(/target/);

  const to = (await gap.boundingBox())!;
  await page.mouse.move(to.x + 30, to.y + 30, { steps: 8 });
  await expect(gap).toHaveClass(/highlight/);
  // The card stays under the pointer however far it is carried.
  const travelled = async () => {
    const held = (await three.boundingBox())!;
    return [held.x + held.width / 2 - (from.x + from.width / 2), held.y + held.height / 2 - (from.y + from.height / 2)];
  };
  await expect.poll(async () => (await travelled())[0]).toBeCloseTo(to.x + 30 - (from.x + 20), 0);
  await expect.poll(async () => (await travelled())[1]).toBeCloseTo(to.y + 30 - (from.y + 20), 0);
  // After the drop the gap is where the card was, and is at once an ordinary gap: no outline fading out there.
  await page.evaluate(() => {
    const fades: string[] = [];
    (window as unknown as { fades: string[] }).fades = fades;
    document.addEventListener('transitionrun', (event) => {
      if ((event.target as Element).classList.contains('gap')) {
        fades.push(event.propertyName);
      }
    });
  });
  await page.mouse.up();

  expect(await slotOf(page, 's3')).toBe(14);
  await expect(page.locator('.status')).toContainText(/Moves\s*1/);
  // The card settles exactly on its new slot once the drop animation is over.
  await expect.poll(async () => (await three.boundingBox())!.x).toBeCloseTo(to.x, 0);
  expect(await page.evaluate(() => (window as unknown as { fades: string[] }).fades)).toEqual([]);
});

test('sends a card back when dropped on a gap it does not fit', async ({ page }) => {
  await open(page, boards.oneMoveFromStuck);
  const four = page.getByRole('button', { name: '4 of hearts' });
  const gap = page.getByRole('button', { name: 'Gap, row 1, position 2' });
  const home = (await four.boundingBox())!;

  await drag(page, four, gap);
  await expect(gap).toHaveClass(/error/);
  expect(await slotOf(page, 'h4')).toBe(2);
  await expect(page.locator('.status')).toContainText(/Moves\s*0/);
  await expect.poll(async () => (await four.boundingBox())!.x).toBeCloseTo(home.x, 0);
});

test('only a card that comes home glints', async ({ page }) => {
  await open(page, boards.open);
  const glinting = () => page.locator('#deck .card').evaluateAll((cards) => cards
    .filter((card) => card.getAnimations({ subtree: true }).some((animation) => (animation.effect as KeyframeEffect).pseudoElement === '::before'))
    .map((card) => card.getAttribute('data-card')));
  const placed = () => page.locator('#deck .card.placed').evaluateAll((cards) => cards.map((card) => card.getAttribute('data-card')));

  // Every legal move in turn: whatever React reorders, the cards already home stay quiet.
  for (let move = 0; move < 4; move += 1) {
    const before = await placed();
    await page.evaluate(() => {
      const { moves, store } = (window as unknown as { cornball: { moves: () => [number, number][]; store: { move: (from: number, to: number) => boolean } } }).cornball;
      const [from, to] = moves().at(-1)!;
      store.move(from, to);
    });
    const home = (await placed()).filter((id) => !before.includes(id));
    // A king that comes home finishes its row, and then the whole row glints.
    const king = home.find((id) => id!.endsWith('13'));
    const expected = king ? (await placed()).filter((id) => id!.startsWith(king[0]!)) : home;
    expect((await glinting()).sort()).toEqual(expected.sort());
    await page.waitForFunction(() => document.getAnimations().length === 0);
  }
});

test('double-click moves a card, undo takes it back', async ({ page }) => {
  await open(page, boards.open);
  await page.getByRole('button', { name: '3 of spades' }).dblclick();
  expect(await slotOf(page, 's3')).toBe(14);

  await page.getByRole('button', { name: 'Undo last move' }).click();
  expect(await slotOf(page, 's3')).toBe(25);
  await expect(page.getByRole('button', { name: 'Undo last move' })).toBeDisabled();
});

test('a click on a gap points out the card that fits', async ({ page }) => {
  await open(page, boards.oneMoveFromStuck);
  await page.getByRole('button', { name: 'Gap, row 1, position 2' }).click();
  await expect(page.getByRole('button', { name: '3 of hearts' })).toHaveClass(/hint/);
});

test('a new game is dealt in the order of the board', async ({ page }) => {
  await open(page);
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.evaluate(() => (window as unknown as { cornball: { store: { newGame: (seed: number) => void } } }).cornball.store.newGame(7));
  await page.waitForFunction(() => document.getAnimations().length > 0);

  // When each card leaves the pile, as a share of its own animation: later for every next card.
  const leaves = await page.locator('#deck .card').evaluateAll((cards) => cards.map((card) => {
    const flight = card.getAnimations().find((animation) => animation.id === 'flip')!;
    const timing = flight.effect!.getComputedTiming();
    return (flight.effect as KeyframeEffect).getKeyframes()[3]!.computedOffset * (timing.duration as number);
  }));
  expect(leaves).toHaveLength(48);
  expect(leaves).toEqual([...leaves].sort((one, other) => one - other));
  expect(new Set(leaves).size).toBe(48);
});

test('a stuck round is reshuffled, Esc included', async ({ page }) => {
  await open(page, boards.oneMoveFromStuck);
  await page.getByRole('button', { name: '3 of hearts' }).dblclick();
  await expect(page.getByRole('dialog', { name: 'End of round 1' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.status')).toContainText(/Round\s*2\/5/);
});

test('a win is saved to the high score list', async ({ page }) => {
  await open(page, boards.oneMoveFromWin);
  await page.getByRole('button', { name: 'King of clubs' }).dblclick();

  const dialog = page.getByRole('dialog', { name: 'Congratulations!' });
  // The table celebrates first, and then the score is counted up.
  await expect(dialog.getByText('6,795')).toBeVisible({ timeout: 10_000 });
  await dialog.getByRole('textbox', { name: 'Enter your name' }).fill('Straw Hat');
  await dialog.getByRole('button', { name: 'Save score' }).click();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.status')).toContainText(/Moves\s*0/);

  await page.getByRole('button', { name: 'High score' }).click();
  await expect(page.getByRole('dialog', { name: 'High scores' }).getByRole('cell', { name: 'Straw Hat' })).toHaveCount(2);
});

test('a finished row glints from end to end and the hat nods, once', async ({ page }) => {
  await open(page, boards.oneMoveFromRow);
  const nods = () => page.locator('.hat').evaluate((hat) => hat.getAnimations().length);
  await page.getByRole('button', { name: 'King of hearts' }).dblclick();
  await expect.poll(nods).toBe(1);
  await page.waitForFunction(() => document.getAnimations().length === 0);
  // The next move finishes no row.
  await page.getByRole('button', { name: '4 of diamonds' }).dblclick();
  expect(await nods()).toBe(0);
});

test('the round-over dialog waits for the glint of a row that the last move finished', async ({ page }) => {
  await open(page, boards.oneMoveFromRowAndStuck);
  await page.getByRole('button', { name: 'King of hearts' }).dblclick();
  await expect.poll(() => page.locator('#deck .card').first().evaluate((card) => card.getAnimations({ subtree: true }).length)).toBe(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'End of round 1' })).toBeVisible();
  expect(await page.locator('#deck .card').first().evaluate((card) => card.getAnimations({ subtree: true }).length)).toBe(0);
});

test('straw rains over a won game and is cleared away', async ({ page }) => {
  await open(page, boards.oneMoveFromWin);
  await page.getByRole('button', { name: 'King of clubs' }).dblclick();
  await expect(page.locator('.confetti i')).toHaveCount(120);
  // No glint on the gaps: it would light up their crosses.
  expect(await page.locator('#deck .gap').evaluateAll((gaps) => gaps.reduce((sum, gap) => sum + gap.getAnimations({ subtree: true }).length, 0))).toBe(0);
  await expect(page.locator('.confetti')).toHaveCount(0, { timeout: 15_000 });
});

test('the cards celebrate a win before the dialog covers them', async ({ page }) => {
  await open(page, boards.oneMoveFromWin);
  await page.getByRole('button', { name: 'King of clubs' }).dblclick();
  await expect(page.locator('#deck')).toHaveClass(/won/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Congratulations!' })).toBeVisible();
});

for (const size of [{ width: 1920, height: 1080 }, { width: 1024, height: 500 }, { width: 667, height: 375 }, { width: 390, height: 760 }]) {
  test(`the whole board fits a ${size.width}x${size.height} screen`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page);
    const deck = (await page.locator('#deck').boundingBox())!;
    const nav = (await page.locator('main > nav').boundingBox())!;
    expect(deck.x).toBeGreaterThanOrEqual(0);
    expect(deck.x + deck.width).toBeLessThanOrEqual(size.width);
    expect(deck.y).toBeGreaterThanOrEqual(nav.y + nav.height);
    expect(deck.y + deck.height).toBeLessThanOrEqual(size.height);
    expect(nav.width).toBeLessThanOrEqual(size.width);
    // Nothing in the top bar may be pushed off the edge.
    const overflow = await page.locator('main > nav').evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(overflow).toBe(0);
  });
}

test('the whole board fits the screen', async ({ page }) => {
  await open(page);
  const viewport = page.viewportSize()!;
  const deck = (await page.locator('#deck').boundingBox())!;
  expect(deck.x).toBeGreaterThanOrEqual(0);
  expect(deck.x + deck.width).toBeLessThanOrEqual(viewport.width);
  expect(deck.y + deck.height).toBeLessThanOrEqual(viewport.height);
});

test.describe('in Swedish', () => {
  test.use({ locale: 'sv-SE' });

  test('uses the Swedish texts', async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle('Lantisen');
    await expect(page.locator('.status')).toContainText(/Omgång\s*1\/5/);
    await page.getByRole('button', { name: 'Om Lantisen' }).click();
    await expect(page.getByRole('dialog', { name: 'Om Lantisen' })).toContainText('Dra ett kort till sin lucka');
  });
});
