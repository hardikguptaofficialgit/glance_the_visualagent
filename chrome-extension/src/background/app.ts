import { ObservationFrameSchema } from '@visual-agent/event-schema';
import { createEnvelope } from '@visual-agent/protocol';
import { ConfigurationManager } from '../core/configuration-manager';
import { EventBus } from '../core/event-bus';
import { HealthMonitor } from '../core/health-monitor';
import { RuntimeMessageSchema, type RuntimeMessage } from '../core/messaging';
import { SessionManager } from '../core/session-manager';
import { ExtensionConfigSchema } from '../core/config-schema';
import { OfflineQueue } from '../storage/offline-queue';
import { IngestClient } from '../sync/ingest-client';
import { isHostExcluded } from '../privacy/exclusions';

interface BackgroundEvents {
  'queue.changed': { depth: number };
  'health.changed': undefined;
}

const FLUSH_ALARM = 'visual-agent.flush';

export class BackgroundApp {
  readonly bus = new EventBus<BackgroundEvents>();
  readonly config = new ConfigurationManager();
  readonly sessions = new SessionManager();
  readonly queue = new OfflineQueue();
  readonly health = new HealthMonitor(this.config, this.queue);
  readonly ingest = new IngestClient(async () => (await this.config.get()).apiBaseUrl);

  async start(): Promise<void> {
    await this.config.get();
    await this.sessions.getActive();
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      void this.handleMessage(message, sender)
        .then(sendResponse)
        .catch((error: unknown) => {
          sendResponse({
            ok: false,
            error: error instanceof Error ? error.message : 'unknown_error',
          });
        });
      return true;
    });

    chrome.alarms.create(FLUSH_ALARM, { periodInMinutes: 1 });
    chrome.alarms.onAlarm.addListener((alarm) => {
      if (alarm.name === FLUSH_ALARM) {
        void this.flushQueue();
      }
    });

    chrome.runtime.onInstalled.addListener(() => {
      void this.sessions.rotate();
    });

    chrome.runtime.onStartup.addListener(() => {
      void this.flushQueue();
    });

    await this.flushQueue();
  }

  private async handleMessage(
    raw: unknown,
    sender: chrome.runtime.MessageSender,
  ): Promise<unknown> {
    const parsed = RuntimeMessageSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: 'invalid_message' };
    }
    const message: RuntimeMessage = parsed.data;

    switch (message.type) {
      case 'health.get':
        return { ok: true, health: await this.health.snapshot() };
      case 'config.get':
        return { ok: true, config: await this.config.get() };
      case 'config.update': {
        const config = await this.config.update(
          ExtensionConfigSchema.partial().parse(message.patch) as Record<string, unknown>,
        );
        return { ok: true, config };
      }
      case 'monitoring.set': {
        const config = await this.config.update({ monitoringEnabled: message.enabled });
        return { ok: true, config };
      }
      case 'consent.set': {
        const config = await this.config.update({
          consentGranted: message.granted,
          monitoringEnabled: message.granted ? true : false,
        });
        return { ok: true, config };
      }
      case 'observation.ingest':
        return this.ingestObservation(message.frame, sender.tab?.id ?? 0);
      case 'queue.flush':
        return { ok: true, result: await this.flushQueue() };
      default: {
        const _exhaustive: never = message;
        return _exhaustive;
      }
    }
  }

  private async ingestObservation(rawFrame: unknown, tabId: number): Promise<unknown> {
    const cfg = await this.config.get();
    if (!cfg.consentGranted || !cfg.monitoringEnabled || !cfg.featureFlags.observation) {
      return { ok: false, error: 'monitoring_disabled' };
    }

    const frame = ObservationFrameSchema.parse({
      ...(rawFrame as Record<string, unknown>),
      tabId,
      signals: Array.isArray((rawFrame as { signals?: unknown }).signals)
        ? (rawFrame as { signals: Record<string, unknown>[] }).signals.map((signal) => ({
            ...signal,
            tabId,
          }))
        : [],
    });
    let hostname = '';
    try {
      hostname = new URL(frame.page.url).hostname;
    } catch {
      return { ok: false, error: 'invalid_page_url' };
    }
    if (isHostExcluded(hostname, cfg.excludedHostPatterns)) {
      return { ok: false, error: 'site_excluded' };
    }

    const session = await this.sessions.touch(new Date(frame.observedAt));
    const envelope = createEnvelope({
      messageId: `msg_${crypto.randomUUID()}`,
      idempotencyKey: `idem_${frame.id}`,
      producedAt: new Date().toISOString(),
      deviceId: cfg.deviceId,
      sessionId: session.sessionId,
      payload: { frames: [frame] },
    });

    await this.queue.enqueue({ id: frame.id, payload: envelope });
    this.bus.emit('queue.changed', { depth: await this.queue.depth() });
    void this.flushQueue();
    return { ok: true, queued: true };
  }

  private async flushQueue() {
    const result = await this.queue.flush((record) => this.ingest.deliver(record));
    if (result.deliveredIds.length > 0) {
      this.health.markSyncSuccess();
    }
    if (result.retriedIds.length > 0 || result.deadLetterIds.length > 0) {
      this.health.markSyncError(
        result.deadLetterIds.length > 0 ? 'QUEUE_DEAD_LETTER' : 'SYNC_RETRY',
      );
    }
    this.bus.emit('health.changed', undefined);
    return result;
  }
}
