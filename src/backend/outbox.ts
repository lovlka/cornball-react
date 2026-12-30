import { currentPeriod, today } from './period';
import type { Backend, HighScore } from './types';

interface Waiting {
  id: string;
  entry: HighScore;
}

const KEY = 'cornball.outbox';

/**
 * High scores on their way out. A score is written down before it is sent and crossed out once it
 * has arrived, so a win without a connection keeps its date and is sent when there is one.
 */
export function createOutbox(send: Backend['saveHighScore'], storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage) {
  const sending = new Set<string>();

  // Storage can be blocked or full. The score is still sent then, it just cannot wait.
  function read(): Waiting[] {
    try {
      return JSON.parse(storage().getItem(KEY) ?? '[]') as Waiting[];
    } catch {
      return [];
    }
  }
  function write(waiting: Waiting[]): void {
    try {
      storage().setItem(KEY, JSON.stringify(waiting));
    } catch {
      // See above.
    }
  }

  async function deliver({ id, entry }: Waiting): Promise<boolean> {
    sending.add(id);
    try {
      await send(entry, id);
      write(read().filter((item) => item.id !== id));
      return true;
    } catch {
      return false;
    } finally {
      sending.delete(id);
    }
  }

  return {
    /** Resolves to whether the score has arrived; if not, it waits for `flush`. */
    save: (name: string, score: number): Promise<boolean> => {
      const item = { id: crypto.randomUUID(), entry: { name, score, period: currentPeriod(), date: today() } };
      write([...read(), item]);
      return deliver(item);
    },
    /** Sends what is waiting. Resolves to whether anything arrived. */
    flush: async (): Promise<boolean> => {
      const results = await Promise.all(read().filter(({ id }) => !sending.has(id)).map(deliver));
      return results.includes(true);
    }
  };
}
