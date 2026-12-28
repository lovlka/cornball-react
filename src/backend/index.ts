import { createLocalBackend } from './local';
import type { Backend } from './types';

export type { Backend, HighScore, Statistic } from './types';

const { FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIRESTORE_PROJECT_ID } = import.meta.env;

/** Whether scores and statistics go to Firestore; otherwise they stay in localStorage. */
export const isRemote = Boolean(FIREBASE_API_KEY && FIRESTORE_PROJECT_ID);

let loaded: Promise<Backend> | undefined;

/** The Firebase SDK is loaded on first use, so it never delays the first deal. */
function load(): Promise<Backend> {
  loaded ??= isRemote
    ? import('./firestore').then(({ createFirestoreBackend }) =>
        createFirestoreBackend({ apiKey: FIREBASE_API_KEY, authDomain: FIREBASE_AUTH_DOMAIN, projectId: FIRESTORE_PROJECT_ID }))
    : Promise.resolve(createLocalBackend());
  return loaded;
}

export const backend: Backend = {
  highScores: (period) => load().then((b) => b.highScores(period)),
  allTimeHigh: () => load().then((b) => b.allTimeHigh()),
  saveHighScore: (name, score) => load().then((b) => b.saveHighScore(name, score)),
  statistics: () => load().then((b) => b.statistics()),
  increment: (name) => load().then((b) => b.increment(name))
};
