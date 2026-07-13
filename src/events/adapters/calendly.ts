import { ExternalEventEnvelope } from '../envelope';
import { buildIdentity } from './build-identity';

export interface CalendlyInviteeEvent {
  event: string;
  created_at: string;
  payload: {
    email: string;
    name?: string;
    uri: string;
    tracking?: { utm_content?: string };
    scheduled_event?: { start_time?: string };
  };
}

function lastUriSegment(uri: string): string {
  const segments = uri.split('/').filter(Boolean);
  return segments[segments.length - 1] ?? uri;
}

export function calendlyToEnvelope(raw: unknown): ExternalEventEnvelope {
  const event = raw as CalendlyInviteeEvent;
  const { payload } = event;

  return {
    eventId: lastUriSegment(payload.uri),
    source: 'calendly',
    kind: 'lifecycle',
    occurredAt: new Date(event.created_at).toISOString(),
    // -- Calendly carries the first-party device id through the tracking UTM content field.
    identity: buildIdentity(payload.tracking?.utm_content, payload.email),
    data: {
      eventType: event.event,
      name: payload.name,
      scheduledStartTime: payload.scheduled_event?.start_time,
    },
    raw,
  };
}
