import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetDatabaseForTests } from './database';
import { OfflineQueue } from './offline-queue';

describe('OfflineQueue', () => {
  beforeEach(async () => {
    await resetDatabaseForTests();
  });

  it('enqueues and acknowledges delivery', async () => {
    const queue = new OfflineQueue();
    await queue.enqueue({ id: 'a1', payload: { n: 1 } });
    expect(await queue.depth()).toBe(1);

    const result = await queue.flush(async () => 'ack');
    expect(result.deliveredIds).toEqual(['a1']);
    expect(await queue.depth()).toBe(0);
  });

  it('retries on retryable failure', async () => {
    const queue = new OfflineQueue();
    await queue.enqueue({ id: 'r1', payload: { n: 1 } });
    const result = await queue.flush(async () => 'retry');
    expect(result.retriedIds).toEqual(['r1']);
    expect(await queue.depth()).toBe(1);
  });

  it('dead-letters permanent failures', async () => {
    const queue = new OfflineQueue();
    await queue.enqueue({ id: 'd1', payload: { n: 1 } });
    const result = await queue.flush(async () => 'dead');
    expect(result.deadLetterIds).toEqual(['d1']);
    expect(await queue.depth()).toBe(0);
  });

  it('is idempotent on duplicate ids', async () => {
    const queue = new OfflineQueue();
    await queue.enqueue({ id: 'x', payload: { a: 1 } });
    await queue.enqueue({ id: 'x', payload: { a: 2 } });
    expect(await queue.depth()).toBe(1);
    const deliver = vi.fn(async () => 'ack' as const);
    await queue.flush(deliver);
    expect(deliver).toHaveBeenCalledTimes(1);
  });
});
