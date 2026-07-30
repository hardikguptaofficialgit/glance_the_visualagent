import type { ManifestV3Export } from './manifest.types';

/**
 * Chrome Manifest V3 for Visual Agent.
 * Permissions are least-privilege for observation + optional tab capture.
 */
export const manifest = {
  manifest_version: 3,
  name: 'Visual Agent',
  version: '0.1.0',
  description: 'Semantic browser activity understanding - privacy-first Visual AI agent.',
  minimum_chrome_version: '116',
  action: {
    default_title: 'Visual Agent',
    default_popup: 'popup.html',
    default_icon: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
      '48': 'icons/icon-48.png',
      '128': 'icons/icon-128.png',
    },
  },
  options_ui: {
    page: 'options.html',
    open_in_tab: true,
  },
  background: {
    service_worker: 'background.js',
    type: 'module',
  },
  icons: {
    '16': 'icons/icon-16.png',
    '32': 'icons/icon-32.png',
    '48': 'icons/icon-48.png',
    '128': 'icons/icon-128.png',
  },
  permissions: [
    'storage',
    'unlimitedStorage',
    'tabs',
    'activeTab',
    'scripting',
    'alarms',
    'idle',
    'webNavigation',
    'downloads',
    'offscreen',
  ],
  host_permissions: ['<all_urls>'],
  optional_permissions: ['clipboardRead'],
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['content.js'],
      run_at: 'document_idle',
      all_frames: false,
    },
  ],
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'; frame-ancestors 'none';",
  },
} as const satisfies ManifestV3Export;
