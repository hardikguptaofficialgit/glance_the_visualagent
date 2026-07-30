import { getDatabase, type QueueRecord } from './database';

export interface EnqueueInput {
  id: string;
  payload: unknown;
  availableAt?: Date;
}

export interface FlushResult {
  deliveredIds: string[];
  retriedIds: string[];
  deadLetterIds: string[];
}

export type DeliverFn = (record: QueueRecord) => Promise<'ack' | 'retry' | 'dead'>;

const MAX_ATTEMPTS = 8;
const BASE_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 15 * 60 * 1_000;

function computeBackoffMs(attempts: number): number {
  const exp = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** Math.max(0, attempts - 1));
  const jitter = Math.floor(Math.random() * 250);
  return exp + jitter;
}

/**
 * Durable outbound queue with exponential backoff and dead-lettering.
 * Service worker crash recovery simply re-opens IDB and flushes again.
 */
export class OfflineQueue {
  /**
   * Persist a payload for later delivery. Idempotent on `id`.
   */
  async enqueue(input: EnqueueInput): Promise<void> {
    const db = await getDatabase();
    const existing = await db.get('outboundQueue', input.id);
    if (existing) {
      return;
    }
    const now = new Date();
    const record: QueueRecord = {
      id: input.id,
      createdAt: now.toISOString(),
      availableAt: (input.availableAt ?? now).toISOString(),
      attempts: 0,
      payload: input.payload,
    };
    await db.put('outboundQueue', record);
  }

  async depth(): Promise<number> {
    const db = await getDatabase();
    return db.count('outboundQueue');
  }

  /**
   * Attempt delivery of due items using the provided transport callback.
   */
  async flush(deliver: DeliverFn, limit = 25): Promise<FlushResult> {
    const db = await getDatabase();
    const nowIso = new Date().toISOString();
    const due = await db.getAllFromIndex('outboundQueue', 'by-available', IDBKeyRange.upperBound(nowIso));
    const batch = due.slice(0, limit);

    const result: FlushResult = {
      deliveredIds: [],
      retriedIds: [],
      deadLetterIds: [],
    };

    for (const record of batch) {
      const outcome = await deliver(record);
      if (outcome === 'ack') {
        await db.delete('outboundQueue', record.id);
        result.deliveredIds.push(record.id);
        continue;
      }

      const attempts = record.attempts + 1;
      if (outcome === 'dead' || attempts >= MAX_ATTEMPTS) {
        await db.put('deadLetter', {
          id: record.id,
          failedAt: new Date().toISOString(),
          attempts,
          payload: record.payload,
          reason: outcome === 'dead' ? 'permanent_failure' : 'max_attempts',
        });
        await db.delete('outboundQueue', record.id);
        result.deadLetterIds.push(record.id);
        continue;
      }

      const availableAt = new Date(Date.now() + computeBackoffMs(attempts)).toISOString();
      await db.put('outboundQueue', {
        ...record,
        attempts,
        availableAt,
        lastError: 'retryable_failure',
      });
      result.retriedIds.push(record.id);
    }

    return result;
  }
}
