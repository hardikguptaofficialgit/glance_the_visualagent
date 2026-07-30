import { describe, expect, it } from 'vitest';
import { ObservationBatchSchema, SemanticEventSchema } from './index.js';

describe('ObservationBatchSchema', () => {
  it('accepts a minimal valid batch', () => {
    const parsed = ObservationBatchSchema.parse({
      frames: [
        {
          id: 'obs_1',
          observedAt: '2026-07-30T12:00:00.000Z',
          tabId: 1,
          page: {
            url: 'https://github.com/acme/repo',
            title: 'acme/repo',
            origin: 'https://github.com',
          },
          signals: [],
        },
      ],
    });

    expect(parsed.frames).toHaveLength(1);
  });
});

describe('SemanticEventSchema', () => {
  it('accepts a coding event', () => {
    const event = SemanticEventSchema.parse({
      id: 'evt_1',
      type: 'started_coding',
      title: 'Started Coding',
      summary: 'User opened an editor and began editing TypeScript.',
      startedAt: '2026-07-30T12:00:00.000Z',
      confidence: 0.86,
      entities: [],
      sourceObservationIds: ['obs_1'],
      provider: { name: 'groq', model: 'meta-llama/llama-4-scout-17b-16e-instruct' },
    });

    expect(event.type).toBe('started_coding');
  });
});
