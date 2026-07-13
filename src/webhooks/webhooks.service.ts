import { BadRequestException, Injectable } from '@nestjs/common';
import { ADAPTERS } from '../events/adapters';
import {
  EventSource,
  ExternalEventEnvelope,
  externalEventEnvelopeSchema,
} from '../events/envelope';
import { EventRouter } from '../queue/event-router';

export interface IngestResult {
  eventId: string;
  source: EventSource;
  kind: ExternalEventEnvelope['kind'];
  status: 'queued';
}

@Injectable()
export class WebhooksService {
  constructor(private readonly router: EventRouter) {}

  async ingest(source: EventSource, raw: unknown): Promise<IngestResult> {
    // -- En prod: verificar la firma del proveedor (Stripe-Signature, etc.) antes de procesar.
    if (!this.verifySignature(source, raw)) {
      throw new BadRequestException('invalid webhook signature');
    }

    const adapter = ADAPTERS[source];
    if (!adapter) {
      throw new BadRequestException(`unsupported source: ${source}`);
    }

    let envelope: ExternalEventEnvelope;
    try {
      envelope = adapter(raw);
    } catch {
      throw new BadRequestException('malformed webhook payload');
    }

    const parsed = externalEventEnvelopeSchema.safeParse(envelope);
    if (!parsed.success) {
      throw new BadRequestException('adapter produced an invalid envelope');
    }

    await this.router.route(envelope);
    return {
      eventId: envelope.eventId,
      source: envelope.source,
      kind: envelope.kind,
      status: 'queued',
    };
  }

  private verifySignature(_source: EventSource, _raw: unknown): boolean {
    // -- Stub para el demo: en prod se valida el HMAC/firma del header del proveedor.
    return true;
  }
}
