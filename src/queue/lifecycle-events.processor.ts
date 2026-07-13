import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ExternalEventEnvelope } from '../events/envelope';
import { ProcessedEventsStore } from './processed-events.store';
import { LIFECYCLE_EVENTS_QUEUE } from './queue.constants';

@Processor(LIFECYCLE_EVENTS_QUEUE)
export class LifecycleEventsProcessor extends WorkerHost {
  constructor(private readonly store: ProcessedEventsStore) {
    super();
  }

  async process(job: Job<ExternalEventEnvelope>): Promise<void> {
    this.store.record(LIFECYCLE_EVENTS_QUEUE, job.data);
  }
}
