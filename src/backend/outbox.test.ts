import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createOutbox } from './outbox';
import type { HighScore } from './types';

/** A list of scores that can be reached or not. */
function createServer() {
  const received = new Map<string, HighScore>();
  const server = {
    online: false,
    received,
    send: vi.fn((entry: HighScore, id: string) => {
      if (!server.online) {
        return Promise.reject(new Error('offline'));
      }
      received.set(id, entry);
      return Promise.resolve();
    })
  };
  return server;
}

describe('outbox', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-01-31T22:00:00Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends a score at once when it can, and once only', async () => {
    const server = createServer();
    server.online = true;
    const outbox = createOutbox(server.send);
    expect(await outbox.save('Hat', 1234)).toBe(true);
    expect(await outbox.flush()).toBe(false);
    expect(server.send).toHaveBeenCalledTimes(1);
  });

  it('keeps a score through a restart and sends it with the date it was made', async () => {
    const server = createServer();
    expect(await createOutbox(server.send).save('Hat', 1234)).toBe(false);

    vi.setSystemTime(new Date('2026-02-03T10:00:00Z'));
    const restarted = createOutbox(server.send);
    expect(await restarted.flush()).toBe(false);
    server.online = true;
    expect(await restarted.flush()).toBe(true);
    expect([...server.received.values()]).toEqual([{ name: 'Hat', score: 1234, date: '2026-01-31', period: '2026-01' }]);
    expect(await restarted.flush()).toBe(false);
  });

  it('tries again under the same id, so a lost answer gives no second entry', async () => {
    const server = createServer();
    const outbox = createOutbox(server.send);
    await outbox.save('Hat', 1234);
    server.online = true;
    await outbox.flush();
    expect(server.send.mock.calls[1]![1]).toBe(server.send.mock.calls[0]![1]);
  });

  it('does not send a score twice at the same time', async () => {
    const server = createServer();
    const outbox = createOutbox(server.send);
    await outbox.save('Hat', 1234);
    server.online = true;
    await Promise.all([outbox.flush(), outbox.flush()]);
    expect(server.send).toHaveBeenCalledTimes(2);
  });

  it('lets one score that is refused not hold up the others', async () => {
    const server = createServer();
    const outbox = createOutbox((entry, id) => (entry.name === 'Refused' ? Promise.reject(new Error('refused')) : server.send(entry, id)));
    await outbox.save('Refused', 1);
    await outbox.save('Hat', 2);
    server.online = true;
    expect(await outbox.flush()).toBe(true);
    expect([...server.received.values()].map((entry) => entry.name)).toEqual(['Hat']);
  });

  it('still sends when nothing can be stored', async () => {
    const server = createServer();
    server.online = true;
    const outbox = createOutbox(server.send, () => {
      throw new Error('blocked');
    });
    expect(await outbox.save('Hat', 1234)).toBe(true);
    expect(server.received.size).toBe(1);
  });
});
