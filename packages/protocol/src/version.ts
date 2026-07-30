/**
 * Current wire protocol version.
 * Increment on breaking envelope changes; additive fields keep the same major.
 */
export const PROTOCOL_VERSION = '1.0.0' as const;

export type ProtocolVersion = typeof PROTOCOL_VERSION;

/** HTTP / WS API version prefix used by the backend. */
export const API_VERSION = 'v1' as const;

/** Header carrying the protocol version on extension ↔ API traffic. */
export const PROTOCOL_VERSION_HEADER = 'X-Visual-Agent-Protocol' as const;

/** Header carrying idempotency keys for ingest batches. */
export const IDEMPOTENCY_KEY_HEADER = 'X-Idempotency-Key' as const;

/** Header for signed request timestamps (unix seconds). */
export const REQUEST_TIMESTAMP_HEADER = 'X-Request-Timestamp' as const;

/** Header for HMAC request signatures. */
export const REQUEST_SIGNATURE_HEADER = 'X-Request-Signature' as const;
