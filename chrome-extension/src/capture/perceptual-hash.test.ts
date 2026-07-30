import { describe, expect, it } from 'vitest';
import { averageHashFromImageData, decideCapture, hashDistance } from './perceptual-hash';

function solidImage(r: number, g: number, b: number): ImageData {
  const width = 16;
  const height = 16;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = 255;
  }
  return { width, height, data, colorSpace: 'srgb' } as ImageData;
}

describe('averageHashFromImageData', () => {
  it('is stable for identical images', () => {
    const a = averageHashFromImageData(solidImage(10, 10, 10));
    const b = averageHashFromImageData(solidImage(10, 10, 10));
    expect(a).toBe(b);
    expect(hashDistance(a, b)).toBe(0);
  });
});

describe('decideCapture', () => {
  it('captures on url change', () => {
    const decision = decideCapture({
      state: { lastHash: null, lastCaptureAt: 0, lastUrl: 'https://a.test/' },
      now: 10_000,
      url: 'https://b.test/',
      trigger: 'user_click',
    });
    expect(decision.shouldCapture).toBe(true);
    expect(decision.trigger).toBe('url_change');
  });

  it('skips near-duplicate hashes', () => {
    const hash = averageHashFromImageData(solidImage(20, 20, 20));
    const decision = decideCapture({
      state: { lastHash: hash, lastCaptureAt: 0, lastUrl: 'https://a.test/' },
      now: 10_000,
      url: 'https://a.test/',
      trigger: 'large_dom_change',
      nextHash: hash,
    });
    expect(decision.shouldCapture).toBe(false);
    expect(decision.reason).toBe('duplicate_hash');
  });
});
