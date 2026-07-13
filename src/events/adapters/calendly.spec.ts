import { calendlyToEnvelope } from './calendly';
import { externalEventEnvelopeSchema } from '../envelope';
import fixture from './__fixtures__/calendly.json';

describe('calendlyToEnvelope', () => {
  const envelope = calendlyToEnvelope(fixture);

  it('produces a schema-valid envelope', () => {
    expect(externalEventEnvelopeSchema.safeParse(envelope).success).toBe(true);
  });

  it('maps an invitee to a lifecycle envelope', () => {
    expect(envelope).toMatchObject({
      eventId: 'SYNTH_INVITEE_001',
      source: 'calendly',
      kind: 'lifecycle',
      identity: { deviceId: 'dev_calendly_abc', email: 'buyer@example.com' },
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
