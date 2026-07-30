import type { ExtensionHealth } from '@visual-agent/event-schema';
import type { ConfigurationManager } from '../core/configuration-manager';
import type { OfflineQueue } from '../storage/offline-queue';

/**
 * Aggregates extension runtime health for popup, options, and sync telemetry.
 */
export class HealthMonitor {
  private lastSuccessfulSyncAt: string | undefined;
  private lastErrorCode: string | undefined;

  constructor(
    private readonly config: ConfigurationManager,
    private readonly queue: OfflineQueue,
  ) {}

  markSyncSuccess(at: Date = new Date()): void {
    this.lastSuccessfulSyncAt = at.toISOString();
    this.lastErrorCode = undefined;
  }

  markSyncError(code: string): void {
    this.lastErrorCode = code;
  }

  async snapshot(): Promise<ExtensionHealth> {
    const cfg = await this.config.get();
    const queueDepth = await this.queue.depth();
    const status =
      this.lastErrorCode != null
        ? 'degraded'
        : cfg.consentGranted && cfg.monitoringEnabled
          ? 'healthy'
          : 'degraded';

    return {
      status,
      checkedAt: new Date().toISOString(),
      monitoringEnabled: cfg.monitoringEnabled,
      consentGranted: cfg.consentGranted,
      queueDepth,
      ...(this.lastSuccessfulSyncAt !== undefined
        ? { lastSuccessfulSyncAt: this.lastSuccessfulSyncAt }
        : {}),
      ...(this.lastErrorCode !== undefined ? { lastErrorCode: this.lastErrorCode } : {}),
      featureFlags: cfg.featureFlags,
    };
  }
}
