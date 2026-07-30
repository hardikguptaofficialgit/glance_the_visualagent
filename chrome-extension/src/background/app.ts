import { ObservationFrameSchema, type ObservationFrame } from '@visual-agent/event-schema';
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
import { TabCaptureService } from '../capture/tab-capture-service';
import type { CaptureTrigger } from '@visual-agent/event-schema';

interface BackgroundEvents {
  'queue.changed': { depth: number };
  'health.changed': undefined;
}

const FLUSH_ALARM = 'visual-agent.flush';

function inferLocalHintFromPage(
  url: string,
  title: string,
): ObservationFrame['localHints'] {
  try {
    const host = new URL(url).hostname;
    if (host.includes('github.com') && url.includes('/pull/')) {
      return { likelyActivity: 'reviewing_pull_request', confidence: 0.55 };
    }
    if (host.includes('stackoverflow.com')) {
      return { likelyActivity: 'searching_stack_overflow', confidence: 0.5 };
    }
    if (host.includes('leetcode.com')) {
      return { likelyActivity: 'solving_leetcode', confidence: 0.5 };
    }
    if (host.includes('figma.com')) {
      return { likelyActivity: 'designing_in_figma', confidence: 0.5 };
    }
    if (host.includes('docs.google.com')) {
      return { likelyActivity: 'writing_report', confidence: 0.45 };
    }
  } catch {
    /* ignore */
  }
  if (title.trim()) {
    return { likelyActivity: 'navigating', confidence: 0.35 };
  }
  return { likelyActivity: 'navigating', confidence: 0.3 };
}

function inferCaptureTrigger(frame: ObservationFrame): CaptureTrigger | null {
  const kinds = new Set(frame.signals.map((s) => s.kind));
  if (kinds.has('navigation')) return 'url_change';
  if (kinds.has('mouse')) return 'user_click';
  if (kinds.has('dom_mutation')) return 'large_dom_change';
  if (kinds.has('browser_idle')) return 'long_idle';
  return null;
}

export class BackgroundApp {
  readonly bus = new EventBus<BackgroundEvents>();
  readonly config = new ConfigurationManager();
  readonly sessions = new SessionManager();
  readonly queue = new OfflineQueue();
  readonly health = new HealthMonitor(this.config, this.queue);
  readonly ingest = new IngestClient(async () => (await this.config.get()).apiBaseUrl);
  readonly captures = new TabCaptureService();
  private readonly lastNavByTab = new Map<number, { url: string; at: number }>();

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

    // OpenOwl-style reliability: observe navigations from the service worker so
    // activity still flows even when a content script failed to inject.
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete') {
        void this.observeTabNavigation(tabId, tab);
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

  /**
   * Creates a navigation observation from tab metadata (no content-script needed).
   */
  private async observeTabNavigation(
    tabId: number,
    tab: chrome.tabs.Tab,
  ): Promise<void> {
    const cfg = await this.config.get();
    if (!cfg.consentGranted || !cfg.monitoringEnabled || !cfg.featureFlags.observation) {
      return;
    }
    const url = tab.url ?? '';
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return;
    }

    let origin = '';
    let hostname = '';
    try {
      const parsed = new URL(url);
      origin = parsed.origin;
      hostname = parsed.hostname;
    } catch {
      return;
    }
    if (isHostExcluded(hostname, cfg.excludedHostPatterns)) {
      return;
    }

    const nowMs = Date.now();
    const previous = this.lastNavByTab.get(tabId);
    if (previous && previous.url === url && nowMs - previous.at < 2_500) {
      return;
    }
    this.lastNavByTab.set(tabId, { url, at: nowMs });

    const now = new Date(nowMs).toISOString();
    const title = (tab.title ?? hostname).slice(0, 2048);
    const page = { url, title, origin };
    const frame: ObservationFrame = {
      id: `obs_${crypto.randomUUID()}`,
      observedAt: now,
      tabId,
      page,
      signals: [
        {
          id: `sig_${crypto.randomUUID()}`,
          kind: 'navigation',
          occurredAt: now,
          tabId,
          page,
          data: { source: 'tabs.onUpdated', transition: 'complete' },
        },
      ],
      localHints: inferLocalHintFromPage(url, title),
    };

    await this.ingestObservation(frame, {
      tab: { id: tabId, windowId: tab.windowId },
    } as chrome.runtime.MessageSender);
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
        return this.ingestObservation(message.frame, sender);
      case 'queue.flush':
        return { ok: true, result: await this.flushQueue() };
      default: {
        const _exhaustive: never = message;
        return _exhaustive;
      }
    }
  }

  private async ingestObservation(
    rawFrame: unknown,
    sender: chrome.runtime.MessageSender,
  ): Promise<unknown> {
    const tabId = sender.tab?.id ?? 0;
    const cfg = await this.config.get();
    if (!cfg.consentGranted || !cfg.monitoringEnabled || !cfg.featureFlags.observation) {
      return { ok: false, error: 'monitoring_disabled' };
    }

    let frame = ObservationFrameSchema.parse({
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

    const trigger = inferCaptureTrigger(frame);
    if (trigger && cfg.featureFlags.screenCapture && tabId > 0) {
      try {
        const capture = await this.captures.capture({
          trigger,
          tabId,
          ...(sender.tab?.windowId !== undefined ? { windowId: sender.tab.windowId } : {}),
        });
        if (
          !capture.skipped &&
          capture.captureId &&
          capture.trigger &&
          capture.perceptualHash &&
          capture.width &&
          capture.height &&
          capture.mimeType &&
          capture.byteLength !== undefined
        ) {
          frame = {
            ...frame,
            screenshot: {
              captureId: capture.captureId,
              trigger: capture.trigger,
              capturedAt: new Date().toISOString(),
              width: capture.width,
              height: capture.height,
              mimeType: capture.mimeType,
              byteLength: capture.byteLength,
              perceptualHash: capture.perceptualHash,
            },
          };
          // Screenshot bytes stay local for now; upload pipeline attaches in sync milestone.
          void capture.dataUrl;
        }
      } catch (error) {
        console.warn('[VisualAgent] capture skipped', error);
      }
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
    return { ok: true, queued: true, captured: Boolean(frame.screenshot) };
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
