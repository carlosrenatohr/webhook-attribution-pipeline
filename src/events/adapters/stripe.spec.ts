import { stripeToEnvelope } from './stripe';
import { externalEventEnvelopeSchema } from '../envelope';
import fixture from './__fixtures__/stripe.json';

describe('stripeToEnvelope', () => {
  const envelope = stripeToEnvelope(fixture);

  it('produces a schema-valid envelope', () => {
    expect(externalEventEnvelopeSchema.safeParse(envelope).success).toBe(true);
  });

  it('maps a checkout session to a revenue envelope', () => {
    expect(envelope).toMatchObject({
      eventId: 'evt_1PmSyntheticStripe001',
      source: 'stripe',
      kind: 'revenue',
      identity: { deviceId: 'dev_stripe_abc', email: 'buyer@example.com' },
    });
  });

  it('normalizes created (unix seconds) to an ISO timestamp', () => {
    expect(envelope.occurredAt).toBe(
      new Date(fixture.created * 1000).toISOString(),
    );
  });

  it('retains the raw payload', () => {
    expect(envelope.raw).toEqual(fixture);
  });
});
