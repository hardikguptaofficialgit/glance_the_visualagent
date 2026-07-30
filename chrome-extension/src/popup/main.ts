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

async function refresh(): Promise<void> {
  const [healthRes, configRes] = await Promise.all([
    sendRuntimeMessage<HealthResponse>({ type: 'health.get' }),
    sendRuntimeMessage<ConfigResponse>({ type: 'config.get' }),
  ]);

  const statusEl = document.getElementById('health-status');
  const queueEl = document.getElementById('queue-depth');
  const consentEl = document.getElementById('consent-toggle');
  const monitorEl = document.getElementById('monitor-toggle');

  if (statusEl && healthRes.health) {
    statusEl.textContent = healthRes.health.status;
  }
  if (queueEl && healthRes.health) {
    queueEl.textContent = String(healthRes.health.queueDepth);
  }
  if (consentEl instanceof HTMLInputElement && configRes.config) {
    consentEl.checked = configRes.config.consentGranted;
  }
  if (monitorEl instanceof HTMLInputElement && configRes.config) {
    monitorEl.checked = configRes.config.monitoringEnabled;
    monitorEl.disabled = !configRes.config.consentGranted;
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
