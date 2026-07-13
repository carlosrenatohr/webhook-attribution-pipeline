import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ExternalEventEnvelope } from '../events/envelope';
import { EventRouter } from './event-router';
import { ProcessedEventsStore } from './processed-events.store';
import { QueueModule } from './queue.module';
import {
  LIFECYCLE_EVENTS_QUEUE,
  REVENUE_MATCHING_QUEUE,
} from './queue.constants';

async function waitFor(
  predicate: () => boolean,
  timeoutMs = 10_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error('waitFor timed out');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

function envelope(
  overrides: Partial<ExternalEventEnvelope> &
    Pick<ExternalEventEnvelope, 'eventId' | 'source' | 'kind'>,
): ExternalEventEnvelope {
  return {
    occurredAt: '2026-07-13T10:00:00.000Z',
    identity: { deviceId: 'dev_1' },
    data: {},
    raw: {},
    ...overrides,
  };
}

describe('QueueModule routing (requires Redis)', () => {
  let app: INestApplication;
  let router: EventRouter;
  let store: ProcessedEventsStore;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [QueueModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    router = app.get(EventRouter);
    store = app.get(ProcessedEventsStore);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('routes revenue and lifecycle envelopes to their own processors', async () => {
    const runId = Date.now();
    const revenue = envelope({
      eventId: `evt_revenue_${runId}`,
      source: 'stripe',
      kind: 'revenue',
    });
    const lifecycle = envelope({
      eventId: `evt_lifecycle_${runId}`,
      source: 'calendly',
      kind: 'lifecycle',
    });

    await router.route(revenue);
    await router.route(lifecycle);

    await waitFor(() => {
      const ids = new Set(store.all().map((p) => p.envelope.eventId));
      return ids.has(revenue.eventId) && ids.has(lifecycle.eventId);
    });

    const processed = store.all();
    const revenueEntry = processed.find(
      (p) => p.envelope.eventId === revenue.eventId,
    );
    const lifecycleEntry = processed.find(
      (p) => p.envelope.eventId === lifecycle.eventId,
    );

    expect(revenueEntry?.queue).toBe(REVENUE_MATCHING_QUEUE);
    expect(lifecycleEntry?.queue).toBe(LIFECYCLE_EVENTS_QUEUE);
  });
});
