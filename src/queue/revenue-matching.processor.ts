import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { AttributionMatcher } from '../attribution/matcher';
import { ExternalEventEnvelope } from '../events/envelope';
import { REVENUE_MATCHING_QUEUE } from './queue.constants';

@Processor(REVENUE_MATCHING_QUEUE)
export class RevenueMatchingProcessor extends WorkerHost {
  constructor(private readonly matcher: AttributionMatcher) {
    super();
  }

  async process(job: Job<ExternalEventEnvelope>): Promise<void> {
    this.matcher.attribute(job.data);
  }
}
