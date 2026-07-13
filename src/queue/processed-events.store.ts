import { Injectable } from '@nestjs/common';
import { ExternalEventEnvelope } from '../events/envelope';

export interface ProcessedEvent {
  queue: string;
  envelope: ExternalEventEnvelope;
}

@Injectable()
export class ProcessedEventsStore {
  private readonly events: ProcessedEvent[] = [];

  record(queue: string, envelope: ExternalEventEnvelope): void {
    this.events.push({ queue, envelope });
  }

  all(): ProcessedEvent[] {
    return [...this.events];
  }
}
