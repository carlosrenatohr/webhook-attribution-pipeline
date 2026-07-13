import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AttributionMatcher } from '../attribution/matcher';
import {
  CONTACTS_REPOSITORY,
  ContactsRepository,
} from '../contacts/contacts.repository';
import { ExternalEventEnvelope } from '../events/envelope';
import { EventRouter } from './event-router';
import { QueueModule } from './queue.module';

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
    Pick<ExternalEventEnvelope, 'eventId' | 'source' | 'kind' | 'identity'>,
): ExternalEventEnvelope {
  return {
    occurredAt: '2026-07-13T10:00:00.000Z',
    data: {},
    raw: {},
    ...overrides,
  };
}

describe('QueueModule routing (requires Redis)', () => {
  let app: INestApplication;
  let router: EventRouter;
  let matcher: AttributionMatcher;
  let contacts: ContactsRepository;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [QueueModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    router = app.get(EventRouter);
    matcher = app.get(AttributionMatcher);
    contacts = app.get<ContactsRepository>(CONTACTS_REPOSITORY);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('routes revenue to the matcher and lifecycle to the resolver', async () => {
    const runId = Date.now();
    const revenue = envelope({
      eventId: `evt_revenue_${runId}`,
      source: 'stripe',
      kind: 'revenue',
      identity: { deviceId: `dev_${runId}` },
    });
    const lifecycleEmail = `life_${runId}@example.com`;
    const lifecycle = envelope({
      eventId: `evt_lifecycle_${runId}`,
      source: 'calendly',
      kind: 'lifecycle',
      identity: { email: lifecycleEmail },
    });

    await router.route(revenue);
    await router.route(lifecycle);

    await waitFor(
      () =>
        matcher.getRecords().some((r) => r.eventId === revenue.eventId) &&
        contacts.findByEmail(lifecycleEmail) !== undefined,
    );

    // -- Revenue reached the revenue processor (attribution record), lifecycle did not.
    expect(
      matcher.getRecords().some((r) => r.eventId === revenue.eventId),
    ).toBe(true);
    expect(
      matcher.getRecords().some((r) => r.eventId === lifecycle.eventId),
    ).toBe(false);
    // -- Lifecycle reached the lifecycle processor (contact resolved by email).
    expect(contacts.findByEmail(lifecycleEmail)).toBeDefined();
  });
});
