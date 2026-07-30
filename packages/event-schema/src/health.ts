import { z } from 'zod';

export const HealthStatusSchema = z.enum(['healthy', 'degraded', 'unhealthy']);

export type HealthStatus = z.infer<typeof HealthStatusSchema>;

export const ExtensionHealthSchema = z.object({
  status: HealthStatusSchema,
  checkedAt: z.string().datetime(),
  monitoringEnabled: z.boolean(),
  consentGranted: z.boolean(),
  queueDepth: z.number().int().nonnegative(),
  lastSuccessfulSyncAt: z.string().datetime().optional(),
  lastErrorCode: z.string().optional(),
  featureFlags: z.record(z.boolean()),
});

export type ExtensionHealth = z.infer<typeof ExtensionHealthSchema>;
