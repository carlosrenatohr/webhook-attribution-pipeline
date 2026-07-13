import { InMemoryContactsRepository } from '../contacts/in-memory.repository';
import { ContactResolver } from '../contacts/resolver';
import { ExternalEventEnvelope } from '../events/envelope';
import { AttributionMatcher } from './matcher';

function revenue(
  identity: ExternalEventEnvelope['identity'],
  eventId = 'evt_rev',
): ExternalEventEnvelope {
  return {
    eventId,
    source: 'stripe',
    kind: 'revenue',
    occurredAt: '2026-07-13T10:00:00.000Z',
    identity,
    data: { amountTotal: 4900, currency: 'usd' },
    raw: {},
  };
}

describe('AttributionMatcher', () => {
  let repo: InMemoryContactsRepository;
  let resolver: ContactResolver;
  let matcher: AttributionMatcher;

  beforeEach(() => {
    repo = new InMemoryContactsRepository();
    resolver = new ContactResolver(repo);
    matcher = new AttributionMatcher(resolver);
  });

  it('(a) attributes revenue to a contact seen earlier by the same deviceId', () => {
    resolver.resolve({ deviceId: 'dev_1', email: 'a@example.com' });

    const result = matcher.attribute(revenue({ deviceId: 'dev_1' }));

    expect(result.matched).toBe(true);
    if (result.matched) {
      expect(result.contact.deviceIds).toContain('dev_1');
      expect(result.record.contactId).toBe(result.contact.id);
    }
    expect(repo.all()).toHaveLength(1);
    expect(matcher.getRecords()).toHaveLength(1);
  });

  it('(b) bridges by email when the deviceId changes', () => {
    const seeded = resolver.resolve({ deviceId: 'dev_1', email: 'a@example.com' });

    const result = matcher.attribute(
      revenue({ deviceId: 'dev_2', email: 'a@example.com' }),
    );

    expect(result.matched).toBe(true);
    if (result.matched) {
      expect(result.contact.id).toBe(seeded.id);
      expect(result.contact.deviceIds).toEqual(['dev_1', 'dev_2']);
    }
    expect(repo.all()).toHaveLength(1);
  });

  it('(c) records an orphan revenue event as unmatched without throwing', () => {
    const result = matcher.attribute(revenue({}, 'evt_orphan'));

    expect(result.matched).toBe(false);
    expect(matcher.getUnmatched()).toHaveLength(1);
    expect(matcher.getRecords()).toHaveLength(0);
    expect(repo.all()).toHaveLength(0);
  });
});
