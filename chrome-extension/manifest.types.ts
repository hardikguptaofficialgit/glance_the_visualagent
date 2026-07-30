/**
 * Minimal Manifest V3 typing used by manifest.config.ts.
 * Avoids pulling a full schema package solely for build-time config.
 */
export interface ManifestV3Export {
  manifest_version: 3;
  name: string;
  version: string;
  description: string;
  minimum_chrome_version?: string;
  action?: {
    default_title?: string;
    default_popup?: string;
    default_icon?: Record<string, string>;
  };
  options_ui?: {
    page: string;
    open_in_tab?: boolean;
  };
  background: {
    service_worker: string;
    type?: 'module';
  };
  icons?: Record<string, string>;
  permissions?: readonly string[];
  host_permissions?: readonly string[];
  optional_permissions?: readonly string[];
  content_scripts?: readonly {
    matches: readonly string[];
    js: readonly string[];
    run_at?: 'document_start' | 'document_end' | 'document_idle';
    all_frames?: boolean;
  }[];
  content_security_policy?: {
    extension_pages?: string;
  };
}
