import { z } from 'zod';

/**
 * Cross-context messages between content scripts, popup, options, and the service worker.
 */
export const RuntimeMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('health.get') }),
  z.object({ type: z.literal('config.get') }),
  z.object({
    type: z.literal('config.update'),
    patch: z.record(z.unknown()),
  }),
  z.object({
    type: z.literal('monitoring.set'),
    enabled: z.boolean(),
  }),
  z.object({
    type: z.literal('consent.set'),
    granted: z.boolean(),
  }),
  z.object({
    type: z.literal('observation.ingest'),
    frame: z.unknown(),
  }),
  z.object({ type: z.literal('queue.flush') }),
]);

export type RuntimeMessage = z.infer<typeof RuntimeMessageSchema>;

export async function sendRuntimeMessage<TResponse>(
  message: RuntimeMessage,
): Promise<TResponse> {
  return chrome.runtime.sendMessage(message) as Promise<TResponse>;
}
