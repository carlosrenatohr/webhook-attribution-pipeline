import { EventSource, ExternalEventEnvelope } from '../envelope';
import { calendlyToEnvelope } from './calendly';
import { stripeToEnvelope } from './stripe';
import { thrivecartToEnvelope } from './thrivecart';

export type WebhookAdapter = (raw: unknown) => ExternalEventEnvelope;

export const ADAPTERS: Record<EventSource, WebhookAdapter> = {
  stripe: stripeToEnvelope,
  calendly: calendlyToEnvelope,
  thrivecart: thrivecartToEnvelope,
};
