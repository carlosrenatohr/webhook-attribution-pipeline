import { Injectable } from '@nestjs/common';
import { Contact } from '../contacts/contacts.repository';
import { ContactResolver } from '../contacts/resolver';
import { EventSource, ExternalEventEnvelope } from '../events/envelope';

export interface AttributionRecord {
  eventId: string;
  contactId: string;
  source: EventSource;
  occurredAt: string;
  data: Record<string, unknown>;
}

export type AttributionResult =
  | { matched: true; record: AttributionRecord; contact: Contact }
  | { matched: false };

@Injectable()
export class AttributionMatcher {
  private readonly records: AttributionRecord[] = [];
  private readonly unmatchedEvents: ExternalEventEnvelope[] = [];

  constructor(private readonly resolver: ContactResolver) {}

  attribute(envelope: ExternalEventEnvelope): AttributionResult {
    const { deviceId, email } = envelope.identity;
    if (deviceId === undefined && email === undefined) {
      this.unmatchedEvents.push(envelope);
      return { matched: false };
    }

    const contact = this.resolver.resolve(envelope.identity);
    const record: AttributionRecord = {
      eventId: envelope.eventId,
      contactId: contact.id,
      source: envelope.source,
      occurredAt: envelope.occurredAt,
      data: envelope.data,
    };
    this.records.push(record);
    return { matched: true, record, contact };
  }

  getRecords(): AttributionRecord[] {
    return [...this.records];
  }

  getUnmatched(): ExternalEventEnvelope[] {
    return [...this.unmatchedEvents];
  }
}
