import { describe, expect, it } from 'vitest';
import { createEnvelope, PROTOCOL_VERSION } from './index.js';

describe('createEnvelope', () => {
  it('stamps the current protocol version', () => {
    const envelope = createEnvelope({
      messageId: 'msg_1',
      idempotencyKey: 'idem_1',
      producedAt: '2026-07-30T00:00:00.000Z',
      deviceId: 'dev_1',
      sessionId: 'ses_1',
      payload: { ok: true },
    });

    expect(envelope.protocolVersion).toBe(PROTOCOL_VERSION);
    expect(envelope.payload).toEqual({ ok: true });
  });
});
