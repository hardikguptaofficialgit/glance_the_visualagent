import { describe, expect, it, vi } from 'vitest';
import type { PageContext } from '@visual-agent/event-schema';
import { SignalFusionEngine } from './fusion-engine';
import type { SignalSource } from './signal-source';

const page: PageContext = {
  url: 'https://example.com/',
  title: 'Example',
  origin: 'https://example.com',
};

describe('SignalFusionEngine', () => {
  it('batches signals within the flush window', () => {
    vi.useFakeTimers();
    const frames: unknown[] = [];
    const engine = new SignalFusionEngine({
      maxSignalsPerFrame: 50,
      flushWindowMs: 250,
      createId: () => `id_${frames.length}_${Math.random()}`,
      now: () => new Date('2026-07-30T12:00:00.000Z'),
      getPageContext: () => page,
      onFrame: (frame) => frames.push(frame),
    });

    let sink: Parameters<SignalSource['start']>[0] | undefined;
    const source: SignalSource = {
      kind: 'mouse',
      start(emit) {
        sink = emit;
      },
      stop() {
        sink = undefined;
      },
    };

    engine.register(source);
    engine.start();
    expect(sink).toBeDefined();

    sink!({
      kind: 'mouse',
      occurredAt: '2026-07-30T12:00:00.000Z',
      page,
      data: { button: 0 },
    });
    sink!({
      kind: 'mouse',
      occurredAt: '2026-07-30T12:00:00.050Z',
      page,
      data: { button: 0 },
    });

    expect(frames).toHaveLength(0);
    vi.advanceTimersByTime(250);
    expect(frames).toHaveLength(1);
    vi.useRealTimers();
  });
});
