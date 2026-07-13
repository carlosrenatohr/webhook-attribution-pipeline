import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ExternalEventEnvelope } from '../events/envelope';
import { ProcessedEventsStore } from './processed-events.store';
import { REVENUE_MATCHING_QUEUE } from './queue.constants';

@Processor(REVENUE_MATCHING_QUEUE)
export class RevenueMatchingProcessor extends WorkerHost {
  constructor(private readonly store: ProcessedEventsStore) {
    super();
  }

  async process(job: Job<ExternalEventEnvelope>): Promise<void> {
    this.store.record(REVENUE_MATCHING_QUEUE, job.data);
  }
}
