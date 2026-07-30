import {
  DEFAULT_EXTENSION_CONFIG,
  ExtensionConfigSchema,
  type ExtensionConfig,
} from './config-schema';

const STORAGE_KEY = 'visualAgent.config.v1';

function createDeviceId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `dev_${crypto.randomUUID()}`;
  }
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function omitUndefined(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

/**
 * Loads, validates, and persists extension configuration via chrome.storage.local.
 */
export class ConfigurationManager {
  private cache: ExtensionConfig | null = null;

  /**
   * Returns the current config, initializing defaults on first run.
   */
  async get(): Promise<ExtensionConfig> {
    if (this.cache) {
      return this.cache;
    }
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    const raw = stored[STORAGE_KEY] as unknown;
    if (raw == null) {
      const created: ExtensionConfig = {
        ...DEFAULT_EXTENSION_CONFIG,
        deviceId: createDeviceId(),
      };
      await this.save(created);
      return created;
    }
    const parsed = ExtensionConfigSchema.safeParse(raw);
    if (!parsed.success) {
      const repaired: ExtensionConfig = {
        ...DEFAULT_EXTENSION_CONFIG,
        deviceId: createDeviceId(),
      };
      await this.save(repaired);
      return repaired;
    }
    this.cache = parsed.data;
    return parsed.data;
  }

  /**
   * Merges a partial update into the current config and persists it.
   * Unknown keys are rejected by Zod validation.
   */
  async update(patch: Record<string, unknown>): Promise<ExtensionConfig> {
    const current = await this.get();
    const next = ExtensionConfigSchema.parse({
      ...current,
      ...omitUndefined(patch),
    });
    await this.save(next);
    return next;
  }

  private async save(config: ExtensionConfig): Promise<void> {
    this.cache = config;
    await chrome.storage.local.set({ [STORAGE_KEY]: config });
  }
}
