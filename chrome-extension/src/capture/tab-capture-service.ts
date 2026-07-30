import type { CaptureTrigger } from '@visual-agent/event-schema';
import {
  averageHashFromImageData,
  decideCapture,
  type CaptureSchedulerState,
} from './perceptual-hash';

export interface TabCaptureRequest {
  trigger: CaptureTrigger;
  tabId: number;
  windowId?: number;
}

export interface TabCaptureOutcome {
  skipped: boolean;
  reason?: string;
  dataUrl?: string;
  perceptualHash?: string;
  width?: number;
  height?: number;
  mimeType?: 'image/jpeg' | 'image/png';
  byteLength?: number;
  trigger?: CaptureTrigger;
  captureId?: string;
}

/**
 * Service-worker tab capture with adaptive scheduling and perceptual dedupe.
 */
export class TabCaptureService {
  private readonly stateByTab = new Map<number, CaptureSchedulerState>();

  async capture(request: TabCaptureRequest): Promise<TabCaptureOutcome> {
    const state = this.stateByTab.get(request.tabId) ?? {
      lastHash: null,
      lastCaptureAt: 0,
      lastUrl: '',
    };

    const now = Date.now();
    const early = decideCapture({
      state,
      now,
      url: state.lastUrl || 'about:blank',
      trigger: request.trigger,
    });
    if (!early.shouldCapture && request.trigger !== 'url_change' && request.trigger !== 'manual') {
      return { skipped: true, reason: early.reason };
    }

    const options: chrome.tabs.CaptureVisibleTabOptions = {
      format: 'jpeg',
      quality: 72,
    };
    const dataUrl =
      request.windowId !== undefined
        ? await chrome.tabs.captureVisibleTab(request.windowId, options)
        : await chrome.tabs.captureVisibleTab(options);

    const { hash, width, height, byteLength } = await this.hashDataUrl(dataUrl);
    const tab = await chrome.tabs.get(request.tabId);
    const url = tab.url ?? state.lastUrl;

    const decision = decideCapture({
      state,
      now,
      url,
      trigger: request.trigger,
      nextHash: hash,
    });

    if (!decision.shouldCapture) {
      return { skipped: true, reason: decision.reason };
    }

    this.stateByTab.set(request.tabId, {
      lastHash: hash,
      lastCaptureAt: now,
      lastUrl: url,
    });

    return {
      skipped: false,
      dataUrl,
      perceptualHash: hash,
      width,
      height,
      mimeType: 'image/jpeg',
      byteLength,
      trigger: decision.trigger ?? request.trigger,
      captureId: `cap_${crypto.randomUUID()}`,
    };
  }

  private async hashDataUrl(dataUrl: string): Promise<{
    hash: string;
    width: number;
    height: number;
    byteLength: number;
  }> {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(64, 64);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      throw new Error('2d context unavailable');
    }
    ctx.drawImage(bitmap, 0, 0, 64, 64);
    const imageData = ctx.getImageData(0, 0, 64, 64);
    const hash = averageHashFromImageData(imageData);
    const width = bitmap.width;
    const height = bitmap.height;
    bitmap.close();
    return { hash, width, height, byteLength: blob.size };
  }
}
