import { sendRuntimeMessage } from '../core/messaging';
import type { ExtensionConfig } from '../core/config-schema';

interface ConfigResponse {
  ok: boolean;
  config?: ExtensionConfig;
}

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing element #${id}`);
  }
  return el as T;
}

async function load(): Promise<void> {
  const res = await sendRuntimeMessage<ConfigResponse>({ type: 'config.get' });
  if (!res.config) {
    return;
  }
  const cfg = res.config;
  requireEl<HTMLInputElement>('api-base-url').value = cfg.apiBaseUrl;
  requireEl<HTMLSelectElement>('capture-quality').value = cfg.captureQuality;
  requireEl<HTMLTextAreaElement>('excluded-hosts').value = cfg.excludedHostPatterns.join('\n');
  requireEl<HTMLInputElement>('flag-observation').checked = cfg.featureFlags.observation;
  requireEl<HTMLInputElement>('flag-capture').checked = cfg.featureFlags.screenCapture;
  requireEl<HTMLInputElement>('flag-ai').checked = cfg.featureFlags.aiInference;
  requireEl<HTMLInputElement>('flag-clipboard').checked = cfg.featureFlags.clipboardSignals;
  requireEl<HTMLInputElement>('flag-network').checked = cfg.featureFlags.networkTiming;
  requireEl<HTMLInputElement>('allow-incognito').checked = cfg.allowIncognito;
}

function bind(): void {
  const form = requireEl<HTMLFormElement>('settings-form');
  const status = requireEl<HTMLParagraphElement>('save-status');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const excluded = requireEl<HTMLTextAreaElement>('excluded-hosts')
      .value.split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const patch = {
      apiBaseUrl: requireEl<HTMLInputElement>('api-base-url').value.trim(),
      captureQuality: requireEl<HTMLSelectElement>('capture-quality').value,
      excludedHostPatterns: excluded,
      allowIncognito: requireEl<HTMLInputElement>('allow-incognito').checked,
      featureFlags: {
        observation: requireEl<HTMLInputElement>('flag-observation').checked,
        screenCapture: requireEl<HTMLInputElement>('flag-capture').checked,
        aiInference: requireEl<HTMLInputElement>('flag-ai').checked,
        clipboardSignals: requireEl<HTMLInputElement>('flag-clipboard').checked,
        networkTiming: requireEl<HTMLInputElement>('flag-network').checked,
      },
    };

    void sendRuntimeMessage({ type: 'config.update', patch }).then((res) => {
      const ok = (res as { ok?: boolean }).ok === true;
      status.textContent = ok ? 'Saved.' : 'Save failed.';
    });
  });
}

bind();
void load();
