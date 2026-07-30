import { z } from 'zod';

export const FeatureFlagsSchema = z.object({
  observation: z.boolean(),
  screenCapture: z.boolean(),
  aiInference: z.boolean(),
  clipboardSignals: z.boolean(),
  networkTiming: z.boolean(),
});

export type FeatureFlags = z.infer<typeof FeatureFlagsSchema>;

export const ExtensionConfigSchema = z.object({
  apiBaseUrl: z.string().url(),
  deviceId: z.string().min(1),
  consentGranted: z.boolean(),
  monitoringEnabled: z.boolean(),
  allowIncognito: z.boolean(),
  excludedHostPatterns: z.array(z.string()).max(500),
  captureQuality: z.enum(['low', 'medium', 'high']),
  idleCaptureSeconds: z.number().int().positive().max(3600),
  featureFlags: FeatureFlagsSchema,
});

export type ExtensionConfig = z.infer<typeof ExtensionConfigSchema>;

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  observation: true,
  screenCapture: true,
  aiInference: true,
  clipboardSignals: false,
  networkTiming: true,
};

export const DEFAULT_EXTENSION_CONFIG: Omit<ExtensionConfig, 'deviceId'> = {
  apiBaseUrl: 'http://localhost:8000',
  consentGranted: false,
  monitoringEnabled: false,
  allowIncognito: false,
  excludedHostPatterns: [],
  captureQuality: 'medium',
  idleCaptureSeconds: 90,
  featureFlags: DEFAULT_FEATURE_FLAGS,
};
