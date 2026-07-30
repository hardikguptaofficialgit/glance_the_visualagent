import type { ProtocolVersion } from './version.js';
import { PROTOCOL_VERSION } from './version.js';

/**
 * Envelope wrapping every client→server ingest payload.
 * `idempotencyKey` must be stable across retries of the same logical batch.
 */
export interface MessageEnvelope<TPayload> {
  readonly protocolVersion: ProtocolVersion;
  readonly messageId: string;
  readonly idempotencyKey: string;
  readonly producedAt: string;
  readonly deviceId: string;
  readonly sessionId: string;
  readonly payload: TPayload;
}

export function createEnvelope<TPayload>(
  input: Omit<MessageEnvelope<TPayload>, 'protocolVersion'>,
): MessageEnvelope<TPayload> {
  return {
    protocolVersion: PROTOCOL_VERSION,
    ...input,
  };
}

/**
 * Server acknowledgement for an ingest batch.
 */
export interface IngestAck {
  readonly acceptedIds: readonly string[];
  readonly duplicateIds: readonly string[];
  readonly rejected: readonly {
    readonly id: string;
    readonly code: string;
    readonly message: string;
  }[];
}
