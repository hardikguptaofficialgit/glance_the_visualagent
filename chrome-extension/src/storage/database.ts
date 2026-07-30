import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

interface QueueRecord {
  id: string;
  createdAt: string;
  availableAt: string;
  attempts: number;
  payload: unknown;
  lastError?: string;
}

interface DeadLetterRecord {
  id: string;
  failedAt: string;
  attempts: number;
  payload: unknown;
  reason: string;
}

interface VisualAgentDb extends DBSchema {
  outboundQueue: {
    key: string;
    value: QueueRecord;
    indexes: { 'by-available': string };
  };
  deadLetter: {
    key: string;
    value: DeadLetterRecord;
  };
}

const DB_NAME = 'visual-agent';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<VisualAgentDb>> | null = null;

/**
 * Opens (or returns) the extension IndexedDB connection.
 */
export function getDatabase(): Promise<IDBPDatabase<VisualAgentDb>> {
  if (!dbPromise) {
    dbPromise = openDB<VisualAgentDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const queue = db.createObjectStore('outboundQueue', { keyPath: 'id' });
        queue.createIndex('by-available', 'availableAt');
        db.createObjectStore('deadLetter', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

/** Test helper: close and drop the database between unit tests. */
export async function resetDatabaseForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('deleteDatabase failed'));
    request.onblocked = () => resolve();
  });
}

export type { QueueRecord, DeadLetterRecord };
