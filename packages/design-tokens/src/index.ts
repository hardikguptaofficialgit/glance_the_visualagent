/** Semantic color tokens — black / white / gray only. */
export const colors = {
  bg: '#000000',
  fg: '#ffffff',
  muted: '#a3a3a3',
  subtle: '#737373',
  line: '#262626',
  fill: '#111111',
  fillHover: '#1a1a1a',
} as const;

/** Spacing scale in pixels. */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 24,
  6: 32,
  7: 48,
} as const;

export const fonts = {
  sans: '"IBM Plex Sans", "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const;
