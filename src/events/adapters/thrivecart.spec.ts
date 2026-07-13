import { thrivecartToEnvelope } from './thrivecart';
import { externalEventEnvelopeSchema } from '../envelope';
import fixture from './__fixtures__/thrivecart.json';

describe('thrivecartToEnvelope', () => {
  const envelope = thrivecartToEnvelope(fixture);

  it('produces a schema-valid envelope', () => {
    expect(externalEventEnvelopeSchema.safeParse(envelope).success).toBe(true);
  });

  it('maps an order to a revenue envelope', () => {
    expect(envelope).toMatchObject({
      eventId: 'TC-SYNTH-1001',
      source: 'thrivecart',
      kind: 'revenue',
      identity: { deviceId: 'dev_thrivecart_abc', email: 'buyer@example.com' },
    });
  });

  it('normalizes created_at to a canonical ISO timestamp', () => {
    expect(envelope.occurredAt).toBe(
      new Date(fixture.created_at).toISOString(),
    );
  });

  it('retains the raw payload', () => {
    expect(envelope.raw).toEqual(fixture);
  });
});
