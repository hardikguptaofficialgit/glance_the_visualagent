import type { PageContext, Signal } from '@visual-agent/event-schema';
import { sendRuntimeMessage } from '../core/messaging';
import { isSensitiveActiveElement } from '../privacy/masking';

function pageContext(): PageContext {
  return {
    url: location.href,
    title: document.title.slice(0, 2048),
    origin: location.origin,
  };
}

function createSignalId(): string {
  return `sig_${crypto.randomUUID()}`;
}

/**
 * Emits a fused observation frame for a single meaningful user action.
 * Full multi-source fusion lands in a subsequent milestone; this establishes
 * the content→background contract with privacy gates.
 */
async function publishSignal(
  kind: Signal['kind'],
  data: Record<string, unknown>,
): Promise<void> {
  if (isSensitiveActiveElement()) {
    return;
  }

  const page = pageContext();
  const signal: Signal = {
    id: createSignalId(),
    kind,
    occurredAt: new Date().toISOString(),
    tabId: 0,
    page,
    data,
  };

  const frame = {
    id: `obs_${crypto.randomUUID()}`,
    observedAt: signal.occurredAt,
    tabId: 0,
    page,
    signals: [signal],
    localHints: inferLocalHint(page, kind),
  };

  await sendRuntimeMessage({ type: 'observation.ingest', frame });
}

function inferLocalHint(
  page: PageContext,
  kind: Signal['kind'],
): { likelyActivity?: string; confidence?: number } | undefined {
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
  if (kind === 'navigation') {
    return { likelyActivity: 'navigating', confidence: 0.35 };
  }
  return undefined;
}

let lastClickAt = 0;

function onClick(event: MouseEvent): void {
  const now = Date.now();
  if (now - lastClickAt < 400) {
    return;
  }
  lastClickAt = now;
  const target = event.target;
  const tag =
    target instanceof Element ? target.tagName.toLowerCase() : 'unknown';
  void publishSignal('mouse', {
    button: event.button,
    targetTag: tag,
    x: event.clientX,
    y: event.clientY,
  });
}

function onVisibility(): void {
  void publishSignal('visibility', {
    state: document.visibilityState,
  });
}

let lastUrl = location.href;

function onMaybeNavigation(): void {
  if (location.href === lastUrl) {
    return;
  }
  lastUrl = location.href;
  void publishSignal('navigation', {
    url: location.href,
    title: document.title,
  });
}

function start(): void {
  document.addEventListener('click', onClick, { capture: true, passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('popstate', onMaybeNavigation);
  const navObserver = new MutationObserver(() => onMaybeNavigation());
  navObserver.observe(document.documentElement, { childList: true, subtree: true });
}

start();
