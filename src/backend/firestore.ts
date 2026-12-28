import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { addDoc, collection, doc, getDocs, getFirestore, increment, limit, orderBy, query, updateDoc, where, type Query } from 'firebase/firestore/lite';
import { currentPeriod, today } from './period';
import type { Backend, HighScore, Statistic } from './types';

export function createFirestoreBackend(options: FirebaseOptions): Backend {
  const db = getFirestore(initializeApp(options));
  const highscore = collection(db, 'highscore');
  const best = [orderBy('score', 'desc'), limit(10)];

  async function scores(q: Query): Promise<HighScore[]> {
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => item.data() as HighScore);
  }

  return {
    highScores: (period) => scores(query(highscore, where('period', '==', period), ...best)),
    allTimeHigh: () => scores(query(highscore, ...best)),
    saveHighScore: async (name, score) => {
      await addDoc(highscore, { name, score, period: currentPeriod(), date: today() } satisfies HighScore);
    },
    statistics: async () => {
      const snapshot = await getDocs(collection(db, 'statistics'));
      return snapshot.docs.map((item): Statistic => ({ name: item.id, value: (item.data() as { value: number }).value }));
    },
    increment: (name) => updateDoc(doc(db, 'statistics', name), { value: increment(1) })
  };
}
