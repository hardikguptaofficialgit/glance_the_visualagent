import {
  IDEMPOTENCY_KEY_HEADER,
  PROTOCOL_VERSION,
  PROTOCOL_VERSION_HEADER,
  type IngestAck,
  type MessageEnvelope,
} from '@visual-agent/protocol';
import type { ObservationBatch } from '@visual-agent/event-schema';
import type { QueueRecord } from '../storage/database';

export class IngestClient {
  constructor(private readonly getApiBaseUrl: () => Promise<string>) {}

  /**
   * Delivers a queued observation batch. Maps HTTP outcomes to queue actions.
   */
  async deliver(record: QueueRecord): Promise<'ack' | 'retry' | 'dead'> {
    const baseUrl = await this.getApiBaseUrl();
    const envelope = record.payload as MessageEnvelope<ObservationBatch>;
    try {
      const response = await fetch(`${baseUrl}/v1/events/ingest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [PROTOCOL_VERSION_HEADER]: PROTOCOL_VERSION,
          [IDEMPOTENCY_KEY_HEADER]: envelope.idempotencyKey,
        },
        body: JSON.stringify(envelope),
      });

      if (response.status === 202 || response.status === 200) {
        await response.json().catch(() => null as IngestAck | null);
        return 'ack';
      }
      if (response.status === 400 || response.status === 422) {
        return 'dead';
      }
      return 'retry';
    } catch {
      return 'retry';
    }
  }
}
