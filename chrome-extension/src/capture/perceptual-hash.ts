import type { CaptureTrigger } from '@visual-agent/event-schema';

/**
 * Average perceptual hash (aHash) over an 8x8 grayscale sample.
 * Fast duplicate detection for adaptive screenshot scheduling.
 */
export function averageHashFromImageData(data: ImageData): string {
  const { width, height, data: pixels } = data;
  const size = 8;
  const samples: number[] = [];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sx = Math.floor((x / size) * width);
      const sy = Math.floor((y / size) * height);
      const idx = (sy * width + sx) * 4;
      const r = pixels[idx] ?? 0;
      const g = pixels[idx + 1] ?? 0;
      const b = pixels[idx + 2] ?? 0;
      samples.push(0.299 * r + 0.587 * g + 0.114 * b);
    }
  }

  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  let bits = '';
  for (const sample of samples) {
    bits += sample >= mean ? '1' : '0';
  }
  return BigInt(`0b${bits}`).toString(16).padStart(16, '0');
}

/**
 * Hamming distance between two hex aHash strings.
 */
export function hashDistance(a: string, b: string): number {
  const left = BigInt(`0x${a}`);
  const right = BigInt(`0x${b}`);
  let x = left ^ right;
  let count = 0;
  while (x) {
    count += Number(x & 1n);
    x >>= 1n;
  }
  return count;
}

export interface CaptureDecision {
  shouldCapture: boolean;
  trigger?: CaptureTrigger;
  reason: string;
}

export interface CaptureSchedulerState {
  lastHash: string | null;
  lastCaptureAt: number;
  lastUrl: string;
}

/**
 * Decides whether a capture is meaningful given recent activity and visual delta.
 */
export function decideCapture(input: {
  state: CaptureSchedulerState;
  now: number;
  url: string;
  trigger: CaptureTrigger;
  nextHash?: string;
  minIntervalMs?: number;
  maxHashDistanceForDuplicate?: number;
}): CaptureDecision {
  const minInterval = input.minIntervalMs ?? 2_000;
  const dupDistance = input.maxHashDistanceForDuplicate ?? 3;

  if (input.now - input.state.lastCaptureAt < minInterval && input.trigger !== 'manual') {
    return { shouldCapture: false, reason: 'min_interval' };
  }

  if (input.trigger === 'url_change' || input.url !== input.state.lastUrl) {
    return { shouldCapture: true, trigger: 'url_change', reason: 'url_changed' };
  }

  if (input.nextHash && input.state.lastHash) {
    const distance = hashDistance(input.nextHash, input.state.lastHash);
    if (distance <= dupDistance) {
      return { shouldCapture: false, reason: 'duplicate_hash' };
    }
  }

  return {
    shouldCapture: true,
    trigger: input.trigger,
    reason: 'meaningful_change',
  };
}
