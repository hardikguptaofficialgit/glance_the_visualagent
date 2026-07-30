import { sendRuntimeMessage } from '../core/messaging';
import type { ExtensionConfig } from '../core/config-schema';
import type { ExtensionHealth } from '@visual-agent/event-schema';

interface HealthResponse {
  ok: boolean;
  health?: ExtensionHealth;
}

interface ConfigResponse {
  ok: boolean;
  config?: ExtensionConfig;
}

function setChip(status: string): void {
  const chip = document.getElementById('status-pill');
  const label = document.getElementById('health-status');
  if (!chip || !label) return;

  chip.classList.remove('g-chip-healthy', 'g-chip-degraded', 'g-chip-unhealthy');
  const normalized = status.toLowerCase();
  if (normalized === 'healthy') {
    chip.classList.add('g-chip-healthy');
  } else if (normalized === 'unhealthy') {
    chip.classList.add('g-chip-unhealthy');
  } else if (normalized === 'degraded') {
    chip.classList.add('g-chip-degraded');
  }
  label.textContent = normalized || 'idle';
}

async function refresh(): Promise<void> {
  const [healthRes, configRes] = await Promise.all([
    sendRuntimeMessage<HealthResponse>({ type: 'health.get' }),
    sendRuntimeMessage<ConfigResponse>({ type: 'config.get' }),
  ]);

  const queueEl = document.getElementById('queue-depth');
  const syncEl = document.getElementById('sync-label');
  const consentEl = document.getElementById('consent-toggle');
  const monitorEl = document.getElementById('monitor-toggle');
  const hintEl = document.getElementById('hint');
  const flushBtn = document.getElementById('flush-btn');

  if (healthRes.health) {
    setChip(healthRes.health.status);
  }
  if (queueEl && healthRes.health) {
    queueEl.textContent = String(healthRes.health.queueDepth);
  }
  if (syncEl && healthRes.health) {
    syncEl.textContent =
      healthRes.health.queueDepth > 0
        ? 'pending'
        : healthRes.health.lastErrorCode
          ? 'retry'
          : 'ready';
  }
  if (consentEl instanceof HTMLInputElement && configRes.config) {
    consentEl.checked = configRes.config.consentGranted;
  }
  if (monitorEl instanceof HTMLInputElement && configRes.config) {
    monitorEl.checked = configRes.config.monitoringEnabled;
    monitorEl.disabled = !configRes.config.consentGranted;
  }
  if (flushBtn instanceof HTMLButtonElement && healthRes.health) {
    flushBtn.disabled = healthRes.health.queueDepth === 0;
  }
  if (hintEl && configRes.config) {
    if (!configRes.config.consentGranted) {
      hintEl.textContent = 'Enable consent, then browse any https page.';
    } else if (!configRes.config.monitoringEnabled) {
      hintEl.textContent = 'Monitoring is off. Turn it on to capture activity.';
    } else if ((healthRes.health?.queueDepth ?? 0) > 0) {
      hintEl.textContent = 'Queued items waiting. Flush now or wait about a minute.';
    } else {
      hintEl.textContent = 'Listening. Open Timeline after you browse.';
    }
  }
}

function bind(): void {
  const consentEl = document.getElementById('consent-toggle');
  const monitorEl = document.getElementById('monitor-toggle');
  const flushBtn = document.getElementById('flush-btn');

  consentEl?.addEventListener('change', () => {
    if (!(consentEl instanceof HTMLInputElement)) return;
    void sendRuntimeMessage({ type: 'consent.set', granted: consentEl.checked }).then(refresh);
  });

  monitorEl?.addEventListener('change', () => {
    if (!(monitorEl instanceof HTMLInputElement)) return;
    void sendRuntimeMessage({ type: 'monitoring.set', enabled: monitorEl.checked }).then(refresh);
  });

  flushBtn?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'queue.flush' }).then(refresh);
  });
}

bind();
void refresh();
