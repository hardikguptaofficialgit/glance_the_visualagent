import type { PageContext } from '@visual-agent/event-schema';
import type { SignalSource } from './signal-source';

type Emit = Parameters<SignalSource['start']>[0];

function currentPage(): PageContext {
  return {
    url: location.href,
    title: document.title.slice(0, 2048),
    origin: location.origin,
  };
}

function createDomSource(
  kind: SignalSource['kind'],
  attach: (emit: Emit) => () => void,
): SignalSource {
  let detach: (() => void) | null = null;
  return {
    kind,
    start(emit) {
      if (detach) {
        return;
      }
      detach = attach(emit);
    },
    stop() {
      detach?.();
      detach = null;
    },
  };
}

export function createMouseSource(): SignalSource {
  return createDomSource('mouse', (emit) => {
    let last = 0;
    const onClick = (event: MouseEvent) => {
      const now = Date.now();
      if (now - last < 300) return;
      last = now;
      const target = event.target;
      emit({
        kind: 'mouse',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: {
          button: event.button,
          x: event.clientX,
          y: event.clientY,
          targetTag: target instanceof Element ? target.tagName.toLowerCase() : 'unknown',
        },
      });
    };
    document.addEventListener('click', onClick, { capture: true, passive: true });
    return () => document.removeEventListener('click', onClick, true);
  });
}

export function createKeyboardSource(): SignalSource {
  return createDomSource('keyboard', (emit) => {
    let last = 0;
    const onKey = (event: KeyboardEvent) => {
      const now = Date.now();
      if (now - last < 400) return;
      last = now;
      // Never record key values — only modifiers + code class for intent fusion.
      emit({
        kind: 'keyboard',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: {
          code: event.code,
          ctrl: event.ctrlKey,
          meta: event.metaKey,
          alt: event.altKey,
          shift: event.shiftKey,
          repeat: event.repeat,
        },
      });
    };
    document.addEventListener('keydown', onKey, { capture: true, passive: true });
    return () => document.removeEventListener('keydown', onKey, true);
  });
}

export function createScrollSource(): SignalSource {
  return createDomSource('scroll', (emit) => {
    let last = 0;
    const onScroll = () => {
      const now = Date.now();
      if (now - last < 500) return;
      last = now;
      emit({
        kind: 'scroll',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: {
          scrollX: window.scrollX,
          scrollY: window.scrollY,
        },
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  });
}

export function createSelectionSource(): SignalSource {
  return createDomSource('selection', (emit) => {
    const onSel = () => {
      const text = window.getSelection()?.toString() ?? '';
      if (!text.trim()) return;
      emit({
        kind: 'selection',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: {
          length: text.length,
          preview: text.slice(0, 80),
        },
      });
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  });
}

export function createFocusSource(): SignalSource {
  return createDomSource('focus', (emit) => {
    const onFocus = (event: FocusEvent) => {
      const target = event.target;
      emit({
        kind: 'focus',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: {
          targetTag: target instanceof Element ? target.tagName.toLowerCase() : 'unknown',
        },
      });
    };
    const onBlur = (event: FocusEvent) => {
      const target = event.target;
      emit({
        kind: 'blur',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: {
          targetTag: target instanceof Element ? target.tagName.toLowerCase() : 'unknown',
        },
      });
    };
    document.addEventListener('focusin', onFocus, true);
    document.addEventListener('focusout', onBlur, true);
    return () => {
      document.removeEventListener('focusin', onFocus, true);
      document.removeEventListener('focusout', onBlur, true);
    };
  });
}

export function createVisibilitySource(): SignalSource {
  return createDomSource('visibility', (emit) => {
    const onVis = () => {
      emit({
        kind: 'visibility',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: { state: document.visibilityState },
      });
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  });
}

export function createNavigationSource(): SignalSource {
  return createDomSource('navigation', (emit) => {
    let lastUrl = location.href;
    const publish = () => {
      if (location.href === lastUrl) return;
      lastUrl = location.href;
      emit({
        kind: 'navigation',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: { url: location.href, title: document.title },
      });
    };
    window.addEventListener('popstate', publish);
    const observer = new MutationObserver(publish);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    return () => {
      window.removeEventListener('popstate', publish);
      observer.disconnect();
    };
  });
}

export function createDomMutationSource(): SignalSource {
  return createDomSource('dom_mutation', (emit) => {
    let last = 0;
    let pending = 0;
    const observer = new MutationObserver((mutations) => {
      pending += mutations.length;
      const now = Date.now();
      if (now - last < 1000) return;
      last = now;
      const count = pending;
      pending = 0;
      emit({
        kind: 'dom_mutation',
        occurredAt: new Date().toISOString(),
        page: currentPage(),
        data: { mutationCount: count },
      });
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: false,
      characterData: false,
    });
    return () => observer.disconnect();
  });
}

export function createIdleSource(idleMs = 60_000): SignalSource {
  return createDomSource('browser_idle', (emit) => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const bump = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        emit({
          kind: 'browser_idle',
          occurredAt: new Date().toISOString(),
          page: currentPage(),
          data: { idleMs },
        });
      }, idleMs);
    };
    const events = ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'] as const;
    for (const name of events) {
      window.addEventListener(name, bump, { passive: true });
    }
    bump();
    return () => {
      if (timer) clearTimeout(timer);
      for (const name of events) {
        window.removeEventListener(name, bump);
      }
    };
  });
}

/**
 * Builds the default content-script signal source set.
 */
export function createDefaultSources(): SignalSource[] {
  return [
    createMouseSource(),
    createKeyboardSource(),
    createScrollSource(),
    createSelectionSource(),
    createFocusSource(),
    createVisibilitySource(),
    createNavigationSource(),
    createDomMutationSource(),
    createIdleSource(),
  ];
}
