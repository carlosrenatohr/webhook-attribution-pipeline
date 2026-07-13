import { externalEventEnvelopeSchema } from './envelope';

const validEnvelope = {
  eventId: 'evt_synthetic_001',
  source: 'stripe',
  kind: 'revenue',
  occurredAt: '2026-07-13T10:00:00.000Z',
  identity: { deviceId: 'dev_abc', email: 'buyer@example.com' },
  data: { amount: 4900, currency: 'usd' },
  raw: { id: 'evt_synthetic_001', object: 'event' },
};

describe('externalEventEnvelopeSchema', () => {
  it('accepts a valid envelope', () => {
    const result = externalEventEnvelopeSchema.safeParse(validEnvelope);
    expect(result.success).toBe(true);
  });

  it('accepts an envelope with an empty identity', () => {
    const result = externalEventEnvelopeSchema.safeParse({
      ...validEnvelope,
      identity: {},
    });
    expect(result.success).toBe(true);
  });

  it('accepts an occurredAt with a timezone offset', () => {
    const result = externalEventEnvelopeSchema.safeParse({
      ...validEnvelope,
      occurredAt: '2026-07-13T10:00:00+02:00',
    });
    expect(result.success).toBe(true);
  });

  it('rejects an unknown source', () => {
    const result = externalEventEnvelopeSchema.safeParse({
      ...validEnvelope,
      source: 'paypal',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a missing eventId', () => {
    const result = externalEventEnvelopeSchema.safeParse({
      source: 'stripe',
      kind: 'revenue',
      occurredAt: '2026-07-13T10:00:00.000Z',
      identity: { deviceId: 'dev_abc' },
      data: {},
      raw: {},
    });
    expect(result.success).toBe(false);
  });

  it('rejects a non-ISO occurredAt', () => {
    const result = externalEventEnvelopeSchema.safeParse({
      ...validEnvelope,
      occurredAt: '2026-07-13 10:00',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a malformed email', () => {
    const result = externalEventEnvelopeSchema.safeParse({
      ...validEnvelope,
      identity: { email: 'not-an-email' },
    });
    expect(result.success).toBe(false);
  });
});
