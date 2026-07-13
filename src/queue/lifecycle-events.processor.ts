import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ContactResolver } from '../contacts/resolver';
import { ExternalEventEnvelope } from '../events/envelope';
import { LIFECYCLE_EVENTS_QUEUE } from './queue.constants';

@Processor(LIFECYCLE_EVENTS_QUEUE)
export class LifecycleEventsProcessor extends WorkerHost {
  constructor(private readonly resolver: ContactResolver) {
    super();
  }

  async process(job: Job<ExternalEventEnvelope>): Promise<void> {
    const { deviceId, email } = job.data.identity;
    // -- Skip identifier-less lifecycle events: nothing to resolve a contact against.
    if (deviceId === undefined && email === undefined) return;
    this.resolver.resolve(job.data.identity);
  }
}
