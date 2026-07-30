type Handler<T> = (payload: T) => void;

/**
 * Typed in-process pub/sub used inside the extension runtime.
 * Not a replacement for chrome.runtime messaging across contexts.
 */
export class EventBus<TEvents extends { [K in keyof TEvents]: unknown }> {
  private readonly handlers = new Map<keyof TEvents, Set<Handler<unknown>>>();

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   */
  on<K extends keyof TEvents>(event: K, handler: Handler<TEvents[K]>): () => void {
    const existing = this.handlers.get(event) ?? new Set<Handler<unknown>>();
    existing.add(handler as Handler<unknown>);
    this.handlers.set(event, existing);
    return () => {
      existing.delete(handler as Handler<unknown>);
      if (existing.size === 0) {
        this.handlers.delete(event);
      }
    };
  }

  /**
   * Emit an event to all current subscribers.
   * Handlers run synchronously; errors are isolated per handler.
   */
  emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    const existing = this.handlers.get(event);
    if (!existing) {
      return;
    }
    for (const handler of existing) {
      try {
        handler(payload);
      } catch (error) {
        console.error(`[EventBus] handler error for ${String(event)}`, error);
      }
    }
  }

  /** Remove all subscribers (used in tests and shutdown). */
  clear(): void {
    this.handlers.clear();
  }
}
