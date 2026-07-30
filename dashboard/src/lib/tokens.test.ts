import { describe, expect, it } from 'vitest';
import { colors } from '@visual-agent/design-tokens';

describe('design tokens', () => {
  it('uses pure black canvas', () => {
    expect(colors.bg).toBe('#000000');
    expect(colors.fg).toBe('#ffffff');
  });
});
