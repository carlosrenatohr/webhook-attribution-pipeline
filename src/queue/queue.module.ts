import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EventRouter } from './event-router';
import { ProcessedEventsStore } from './processed-events.store';
import { RevenueMatchingProcessor } from './revenue-matching.processor';
import { LifecycleEventsProcessor } from './lifecycle-events.processor';
import {
  LIFECYCLE_EVENTS_QUEUE,
  REVENUE_MATCHING_QUEUE,
} from './queue.constants';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    BullModule.registerQueue(
      { name: REVENUE_MATCHING_QUEUE },
      { name: LIFECYCLE_EVENTS_QUEUE },
    ),
  ],
  providers: [
    EventRouter,
    ProcessedEventsStore,
    RevenueMatchingProcessor,
    LifecycleEventsProcessor,
  ],
  exports: [EventRouter, ProcessedEventsStore],
})
export class QueueModule {}
