import { ExternalEventEnvelope } from '../envelope';
import { buildIdentity } from './build-identity';

export interface ThrivecartOrderEvent {
  event: string;
  order_id: string;
  created_at: string;
  customer: { email: string };
  order: { total: number; currency: string };
  passthrough?: { device_id?: string };
}

export function thrivecartToEnvelope(raw: unknown): ExternalEventEnvelope {
  const event = raw as ThrivecartOrderEvent;

  return {
    eventId: event.order_id,
    source: 'thrivecart',
    kind: 'revenue',
    occurredAt: new Date(event.created_at).toISOString(),
    identity: buildIdentity(event.passthrough?.device_id, event.customer?.email),
    data: {
      event: event.event,
      total: event.order.total,
      currency: event.order.currency,
    },
    raw,
  };
}
