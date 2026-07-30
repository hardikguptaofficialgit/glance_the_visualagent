import type { ObservationFrame, Signal } from '@visual-agent/event-schema';
import { sendRuntimeMessage } from '../core/messaging';
import { isSensitiveActiveElement } from '../privacy/masking';
import { SignalFusionEngine } from '../observation/fusion-engine';
import { createDefaultSources } from '../observation/sources';

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function pageContext() {
  return {
    url: location.href,
    title: document.title.slice(0, 2048),
    origin: location.origin,
  };
}

function inferLocalHint(
  page: ReturnType<typeof pageContext>,
  signals: readonly Signal[],
): ObservationFrame['localHints'] {
  const host = (() => {
    try {
      return new URL(page.url).hostname;
    } catch {
      return '';
    }
  })();

  if (host.includes('github.com') && page.url.includes('/pull/')) {
    return { likelyActivity: 'reviewing_pull_request', confidence: 0.55 };
  }
  if (host.includes('stackoverflow.com')) {
    return { likelyActivity: 'searching_stack_overflow', confidence: 0.5 };
  }
  if (host.includes('leetcode.com')) {
    return { likelyActivity: 'solving_leetcode', confidence: 0.5 };
  }
  if (host.includes('figma.com')) {
    return { likelyActivity: 'designing_in_figma', confidence: 0.5 };
  }
  if (host.includes('docs.google.com')) {
    return { likelyActivity: 'writing_report', confidence: 0.45 };
  }
  if (signals.some((s) => s.kind === 'navigation')) {
    return { likelyActivity: 'navigating', confidence: 0.35 };
  }
  return undefined;
}

async function publishFrame(frame: ObservationFrame): Promise<void> {
  if (isSensitiveActiveElement()) {
    return;
  }
  const hints = inferLocalHint(frame.page, frame.signals);
  const enriched: ObservationFrame = hints ? { ...frame, localHints: hints } : frame;
  await sendRuntimeMessage({ type: 'observation.ingest', frame: enriched });
}

function start(): void {
  const engine = new SignalFusionEngine({
    maxSignalsPerFrame: 40,
    flushWindowMs: 750,
    createId: () => createId('obs'),
    now: () => new Date(),
    getPageContext: pageContext,
    onFrame: (frame) => {
      void publishFrame(frame);
    },
  });

  for (const source of createDefaultSources()) {
    engine.register(source);
  }
  engine.start();
}

start();
