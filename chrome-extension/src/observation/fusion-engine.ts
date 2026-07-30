import type { ObservationFrame, PageContext, Signal } from '@visual-agent/event-schema';
import type { SignalSource } from './signal-source';

export interface FusionOptions {
  /** Maximum signals buffered before forcing a frame flush. */
  maxSignalsPerFrame: number;
  /** Flush window in milliseconds after the first signal in a frame. */
  flushWindowMs: number;
  createId: () => string;
  now: () => Date;
  getPageContext: () => PageContext;
  onFrame: (frame: ObservationFrame) => void;
}

/**
 * Collects heterogeneous signals into observation frames on a short time window.
 */
export class SignalFusionEngine {
  private readonly sources: SignalSource[] = [];
  private buffer: Signal[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private started = false;

  constructor(private readonly options: FusionOptions) {}

  register(source: SignalSource): void {
    this.sources.push(source);
    if (this.started) {
      source.start((partial) => this.accept(partial));
    }
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    for (const source of this.sources) {
      source.start((partial) => this.accept(partial));
    }
  }

  stop(): void {
    this.started = false;
    for (const source of this.sources) {
      source.stop();
    }
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.flush();
  }

  private accept(partial: Omit<Signal, 'id' | 'tabId'> & { id?: string }): void {
    const signal: Signal = {
      id: partial.id ?? this.options.createId(),
      kind: partial.kind,
      occurredAt: partial.occurredAt,
      tabId: 0,
      page: partial.page,
      data: partial.data,
      ...(partial.frameId !== undefined ? { frameId: partial.frameId } : {}),
    };
    this.buffer.push(signal);
    if (this.buffer.length >= this.options.maxSignalsPerFrame) {
      this.flush();
      return;
    }
    if (!this.flushTimer) {
      this.flushTimer = setTimeout(() => {
        this.flushTimer = null;
        this.flush();
      }, this.options.flushWindowMs);
    }
  }

  private flush(): void {
    if (this.buffer.length === 0) {
      return;
    }
    const signals = this.buffer;
    this.buffer = [];
    const observedAt = this.options.now().toISOString();
    const frame: ObservationFrame = {
      id: this.options.createId(),
      observedAt,
      tabId: 0,
      page: this.options.getPageContext(),
      signals,
    };
    this.options.onFrame(frame);
  }
}
