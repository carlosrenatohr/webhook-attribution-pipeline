import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ExternalEventEnvelope } from '../events/envelope';
import {
  LIFECYCLE_EVENTS_QUEUE,
  REVENUE_MATCHING_QUEUE,
} from './queue.constants';

@Injectable()
export class EventRouter {
  constructor(
    @InjectQueue(REVENUE_MATCHING_QUEUE) private readonly revenueQueue: Queue,
    @InjectQueue(LIFECYCLE_EVENTS_QUEUE) private readonly lifecycleQueue: Queue,
  ) {}

  async route(envelope: ExternalEventEnvelope): Promise<void> {
    const queue =
      envelope.kind === 'revenue' ? this.revenueQueue : this.lifecycleQueue;
    // -- jobId = eventId gives idempotent enqueue: a redelivered webhook is a no-op.
    await queue.add(envelope.source, envelope, {
      jobId: envelope.eventId,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }
}
