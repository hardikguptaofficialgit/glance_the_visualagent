/**
 * Stable machine-readable error codes exchanged across API, worker, and clients.
 * Messages may be localized; codes must not change meaning.
 */
export const ErrorCode = {
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  RATE_LIMITED: 'RATE_LIMITED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  PROTOCOL_UNSUPPORTED: 'PROTOCOL_UNSUPPORTED',
  REPLAY_REJECTED: 'REPLAY_REJECTED',
  CONSENT_REQUIRED: 'CONSENT_REQUIRED',
  MONITORING_PAUSED: 'MONITORING_PAUSED',
  SITE_EXCLUDED: 'SITE_EXCLUDED',
  QUEUE_DEAD_LETTER: 'QUEUE_DEAD_LETTER',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  INFERENCE_FAILED: 'INFERENCE_FAILED',
  INTERNAL: 'INTERNAL',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ProtocolErrorBody {
  readonly code: ErrorCode;
  readonly message: string;
  readonly details?: Readonly<Record<string, unknown>>;
  readonly requestId?: string;
}
