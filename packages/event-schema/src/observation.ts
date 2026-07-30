import { z } from 'zod';
import { PageContextSchema, SignalSchema } from './signal.js';

export const CaptureTriggerSchema = z.enum([
  'url_change',
  'large_dom_change',
  'user_click',
  'long_idle',
  'manual',
  'page_transition',
  'form_submit',
  'ai_confidence_drop',
  'periodic_heartbeat',
]);

export type CaptureTrigger = z.infer<typeof CaptureTriggerSchema>;

export const ScreenshotRefSchema = z.object({
  captureId: z.string().min(1),
  trigger: CaptureTriggerSchema,
  capturedAt: z.string().datetime(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  mimeType: z.enum(['image/webp', 'image/jpeg', 'image/png']),
  byteLength: z.number().int().nonnegative(),
  perceptualHash: z.string().min(1),
  /** Content-addressed storage key once uploaded; absent while local-only. */
  storageKey: z.string().min(1).optional(),
});

export type ScreenshotRef = z.infer<typeof ScreenshotRefSchema>;

/**
 * Fused observation frame: reduced signals + optional screenshot reference.
 * This is what leaves the extension toward the backend.
 */
export const ObservationFrameSchema = z.object({
  id: z.string().min(1),
  observedAt: z.string().datetime(),
  tabId: z.number().int().nonnegative(),
  page: PageContextSchema,
  signals: z.array(SignalSchema).max(500),
  screenshot: ScreenshotRefSchema.optional(),
  /** Extension-local activity hypothesis before server-side inference. */
  localHints: z
    .object({
      likelyActivity: z.string().max(128).optional(),
      confidence: z.number().min(0).max(1).optional(),
    })
    .optional(),
});

export type ObservationFrame = z.infer<typeof ObservationFrameSchema>;

export const ObservationBatchSchema = z.object({
  frames: z.array(ObservationFrameSchema).min(1).max(100),
});

export type ObservationBatch = z.infer<typeof ObservationBatchSchema>;
