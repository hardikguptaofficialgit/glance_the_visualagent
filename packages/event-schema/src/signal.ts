import { z } from 'zod';

/**
 * Low-level browser signal kinds emitted by observation sources.
 * These are inputs to fusion — not user-facing semantic events.
 */
export const SignalKind = z.enum([
  'mouse',
  'keyboard',
  'scroll',
  'clipboard',
  'selection',
  'focus',
  'blur',
  'navigation',
  'dom_mutation',
  'performance',
  'intersection',
  'visibility',
  'download',
  'upload',
  'media',
  'fullscreen',
  'window_focus',
  'tab_change',
  'history',
  'resource_timing',
  'network_timing',
  'browser_idle',
]);

export type SignalKind = z.infer<typeof SignalKind>;

export const PageContextSchema = z.object({
  url: z.string().url(),
  title: z.string().max(2048),
  origin: z.string().min(1),
  faviconUrl: z.string().url().optional(),
});

export type PageContext = z.infer<typeof PageContextSchema>;

export const SignalSchema = z.object({
  id: z.string().min(1),
  kind: SignalKind,
  occurredAt: z.string().datetime(),
  tabId: z.number().int().nonnegative(),
  frameId: z.number().int().nonnegative().optional(),
  page: PageContextSchema,
  /** Scrubbed, privacy-safe attributes specific to the signal kind. */
  data: z.record(z.unknown()),
});

export type Signal = z.infer<typeof SignalSchema>;
