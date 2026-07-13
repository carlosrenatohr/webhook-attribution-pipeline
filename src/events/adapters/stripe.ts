import { ExternalEventEnvelope } from '../envelope';
import { buildIdentity } from './build-identity';

export interface StripeCheckoutEvent {
  id: string;
  type: string;
  created: number;
  data: {
    object: {
      amount_total: number | null;
      currency: string;
      client_reference_id: string | null;
      customer_details: { email: string | null } | null;
    };
  };
}

export function stripeToEnvelope(raw: unknown): ExternalEventEnvelope {
  const event = raw as StripeCheckoutEvent;
  const session = event.data.object;

  return {
    eventId: event.id,
    source: 'stripe',
    kind: 'revenue',
    occurredAt: new Date(event.created * 1000).toISOString(),
    identity: buildIdentity(
      session.client_reference_id,
      session.customer_details?.email,
    ),
    data: {
      type: event.type,
      amountTotal: session.amount_total,
      currency: session.currency,
    },
    raw,
  };
}
