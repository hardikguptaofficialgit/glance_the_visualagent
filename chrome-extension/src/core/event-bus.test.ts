import { describe, expect, it, vi } from 'vitest';
import { EventBus } from './event-bus';

interface TestEvents {
  ping: { value: number };
  voidish: undefined;
}

describe('EventBus', () => {
  it('delivers payloads to subscribers', () => {
    const bus = new EventBus<TestEvents>();
    const spy = vi.fn();
    bus.on('ping', spy);
    bus.emit('ping', { value: 42 });
    expect(spy).toHaveBeenCalledWith({ value: 42 });
  });

  it('unsubscribes cleanly', () => {
    const bus = new EventBus<TestEvents>();
    const spy = vi.fn();
    const off = bus.on('ping', spy);
    off();
    bus.emit('ping', { value: 1 });
    expect(spy).not.toHaveBeenCalled();
  });

  it('isolates handler failures', () => {
    const bus = new EventBus<TestEvents>();
    const good = vi.fn();
    bus.on('ping', () => {
      throw new Error('boom');
    });
    bus.on('ping', good);
    bus.emit('ping', { value: 7 });
    expect(good).toHaveBeenCalledWith({ value: 7 });
  });
});
