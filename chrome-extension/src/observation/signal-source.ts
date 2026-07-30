import type { Signal, SignalKind } from '@visual-agent/event-schema';

/**
 * Contract for an observation signal source plugin.
 * Sources push into the fusion pipeline; they never talk to the network.
 */
export interface SignalSource {
  readonly kind: SignalKind;
  /** Begin listening. Must be idempotent. */
  start(emit: (signal: Omit<Signal, 'id' | 'tabId'> & { id?: string }) => void): void;
  /** Stop listening and release resources. */
  stop(): void;
}
