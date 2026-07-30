/** WebSocket channel names used by the dashboard realtime layer. */
export const WsChannel = {
  EVENTS: 'events',
  SESSION: 'session',
  HEALTH: 'health',
} as const;

export type WsChannel = (typeof WsChannel)[keyof typeof WsChannel];

export const WsServerEventType = {
  EVENT_CREATED: 'event.created',
  EVENT_UPDATED: 'event.updated',
  SESSION_UPDATED: 'session.updated',
  HEALTH_CHANGED: 'health.changed',
  PING: 'ping',
} as const;

export type WsServerEventType = (typeof WsServerEventType)[keyof typeof WsServerEventType];

export interface WsServerMessage<TData = unknown> {
  readonly type: WsServerEventType;
  readonly channel: WsChannel;
  readonly occurredAt: string;
  readonly data: TData;
}
