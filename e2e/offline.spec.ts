import { expect, test, type BrowserContext, type Page } from '@playwright/test';

interface Write {
  update: { name: string; fields: Record<string, { stringValue?: string; integerValue?: string }> };
}

interface Firestore {
  /** Playwright answers a routed request even when the browser is offline, so the fake has its own switch. */
  online: boolean;
  scores: Write[];
}

/** Answers for Firestore, and keeps every other request on this machine. */
async function fakeFirestore(context: BrowserContext): Promise<Firestore> {
  const firestore: Firestore = { online: true, scores: [] };
  await context.route((url) => url.hostname !== 'localhost', async (route) => {
    const request = route.request();
    if (!firestore.online || !request.url().includes('firestore.googleapis.com')) {
      return route.abort('internetdisconnected');
    }
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (request.method() === 'OPTIONS') {
      return route.fulfill({ headers });
    }
    if (request.url().includes(':commit')) {
      const { writes } = request.postDataJSON() as { writes: Write[] };
      firestore.scores.push(...writes.filter((write) => write.update.name.includes('/highscore/')));
      return route.fulfill({ headers, json: { writeResults: writes.map(() => ({})), commitTime: '2026-01-01T00:00:00Z' } });
    }
    return route.fulfill({ headers, json: [{ readTime: '2026-01-01T00:00:00Z' }] });
  });
  return firestore;
}

/** Visits the game once, then cuts the connection and opens it again. */
async function openOffline(page: Page, context: BrowserContext, path: string): Promise<Firestore> {
  const firestore = await fakeFirestore(context);
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(({ active }) => new Promise<void>((resolve) => {
    const check = () => active!.state === 'activated' && resolve();
    active!.addEventListener('statechange', check);
    check();
  })));
  firestore.online = false;
  await context.setOffline(true);
  await page.goto(path);
  await expect(page.locator('#deck')).not.toHaveClass(/loading/);
  // The connection is really gone, also for the service worker: a file it does not have fails.
  expect(await page.evaluate(() => fetch('/share.png').then(() => 'online', () => 'offline'))).toBe('offline');
  return firestore;
}

test('the game opens and plays without a connection', async ({ page, context }) => {
  await openOffline(page, context, '/?seed=1');
  await page.reload();
  await expect(page.locator('#deck .card')).toHaveCount(48);
  const loaded = () => page.locator('#deck .card img').evaluateAll((images: HTMLImageElement[]) => images.filter((image) => image.complete && image.naturalWidth > 0).length);
  await expect.poll(loaded).toBe(48);

  await page.getByRole('button', { name: 'High score' }).click();
  const scores = page.getByRole('dialog', { name: 'High scores' });
  await expect(scores.getByText('The high scores can\'t be loaded.')).toBeVisible();
  await scores.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Statistics' }).click();
  await expect(page.getByRole('dialog', { name: 'Statistics' }).getByText('The statistics can\'t be loaded.')).toBeVisible();
});

test('a win without a connection is sent when there is one', async ({ page, context }) => {
  const firestore = await openOffline(page, context, '/?debug&board=oneMoveFromWin');
  await page.getByRole('button', { name: 'King of clubs' }).dblclick();

  const dialog = page.getByRole('dialog', { name: 'Congratulations!' });
  await expect(dialog.getByText('sent when you are back online')).toBeVisible({ timeout: 10_000 });
  await dialog.getByRole('textbox', { name: 'Enter your name' }).fill('Straw Hat');
  await dialog.getByRole('button', { name: 'Save score' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // It outlives the page, and leaves by itself.
  await page.reload();
  await expect(page.locator('#deck .card')).toHaveCount(48);
  expect(firestore.scores).toEqual([]);
  firestore.online = true;
  await context.setOffline(false);
  await expect.poll(() => firestore.scores.length).toBe(1);
  expect(firestore.scores[0]!.update.fields).toMatchObject({ name: { stringValue: 'Straw Hat' }, score: { integerValue: '6795' } });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cornball.outbox'))).toBe('[]');
});

test('the browser finds the game installable', async ({ page, context }) => {
  await fakeFirestore(context);
  await page.goto('/');
  const session = await context.newCDPSession(page);
  const { errors } = await session.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  const { installabilityErrors } = await session.send('Page.getInstallabilityErrors');
  // Playwright's contexts are incognito windows, where nothing can be installed.
  expect(installabilityErrors.map((error) => error.errorId).filter((id) => id !== 'in-incognito')).toEqual([]);
});
