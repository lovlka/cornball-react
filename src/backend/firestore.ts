import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { collection, doc, getDoc, getDocs, getFirestore, increment, limit, orderBy, query, setDoc, updateDoc, where, type Query } from 'firebase/firestore/lite';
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
    saveHighScore: async (entry, id) => {
      const ref = doc(highscore, id);
      try {
        await setDoc(ref, entry);
      } catch (error) {
        // Refused because an earlier attempt did arrive, and only its answer was lost?
        if (!(await getDoc(ref)).exists()) {
          throw error;
        }
      }
    },
    statistics: async () => {
      const snapshot = await getDocs(collection(db, 'statistics'));
      return snapshot.docs.map((item): Statistic => ({ name: item.id, value: (item.data() as { value: number }).value }));
    },
    increment: (name) => updateDoc(doc(db, 'statistics', name), { value: increment(1) })
  };
}
