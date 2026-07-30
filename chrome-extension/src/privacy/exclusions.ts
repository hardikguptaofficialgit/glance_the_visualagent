/**
 * Hostname exclusion matching for privacy controls.
 * Patterns support exact hosts and leading `*.` wildcards (e.g. `*.bank.com`).
 */
export function isHostExcluded(hostname: string, patterns: readonly string[]): boolean {
  const host = hostname.toLowerCase();
  for (const pattern of patterns) {
    const p = pattern.trim().toLowerCase();
    if (!p) {
      continue;
    }
    if (p.startsWith('*.')) {
      const suffix = p.slice(1); // ".example.com"
      if (host.endsWith(suffix) || host === p.slice(2)) {
        return true;
      }
      continue;
    }
    if (host === p) {
      return true;
    }
  }
  return false;
}
