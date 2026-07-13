import { z } from 'zod';

export const EVENT_SOURCES = ['stripe', 'calendly', 'thrivecart'] as const;
export type EventSource = (typeof EVENT_SOURCES)[number];

export const EVENT_KINDS = ['revenue', 'lifecycle'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

// -- Normalized cross-platform shape every adapter emits: identity for
// resolution, data for normalized fields, raw for the untouched payload.
export const externalEventEnvelopeSchema = z.object({
  eventId: z.string().min(1),
  source: z.enum(EVENT_SOURCES),
  kind: z.enum(EVENT_KINDS),
  occurredAt: z.string().datetime({ offset: true }),
  identity: z.object({
    deviceId: z.string().min(1).optional(),
    email: z.string().email().optional(),
  }),
  data: z.record(z.string(), z.unknown()),
  raw: z.unknown(),
});

export type ExternalEventEnvelope = z.infer<typeof externalEventEnvelopeSchema>;
