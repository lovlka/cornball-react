import { createLocalBackend } from './local';
import { createOutbox } from './outbox';
import type { Backend } from './types';

export type { Backend, HighScore, Statistic } from './types';

const { FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIRESTORE_PROJECT_ID } = import.meta.env;

/** Whether scores and statistics go to Firestore; otherwise they stay in localStorage. */
export const isRemote = Boolean(FIREBASE_API_KEY && FIRESTORE_PROJECT_ID);

let loaded: Promise<Backend> | undefined;

/** The Firebase SDK is loaded on first use, so it never delays the first deal. */
function create(): Promise<Backend> {
  return isRemote
    ? import('./firestore').then(({ createFirestoreBackend }) =>
        createFirestoreBackend({ apiKey: FIREBASE_API_KEY, authDomain: FIREBASE_AUTH_DOMAIN, projectId: FIRESTORE_PROJECT_ID }))
    : Promise.resolve(createLocalBackend());
}

function load(): Promise<Backend> {
  loaded ??= create().catch((error: unknown) => {
    // The SDK could not be fetched: the next call tries again.
    loaded = undefined;
    throw error;
  });
  return loaded;
}

const outbox = createOutbox((entry, id) => load().then((b) => b.saveHighScore(entry, id)));

export const backend = {
  highScores: (period: string) => load().then((b) => b.highScores(period)),
  allTimeHigh: () => load().then((b) => b.allTimeHigh()),
  /** Resolves to whether the score has arrived; if not, it waits until `sendWaiting`. */
  saveHighScore: outbox.save,
  sendWaiting: outbox.flush,
  statistics: () => load().then((b) => b.statistics()),
  increment: (name: string) => load().then((b) => b.increment(name))
};
