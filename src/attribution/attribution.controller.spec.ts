import { InMemoryContactsRepository } from '../contacts/in-memory.repository';
import { ContactResolver } from '../contacts/resolver';
import { ExternalEventEnvelope } from '../events/envelope';
import { AttributionController } from './attribution.controller';
import { AttributionMatcher } from './matcher';

function revenue(
  identity: ExternalEventEnvelope['identity'],
  eventId: string,
): ExternalEventEnvelope {
  return {
    eventId,
    source: 'stripe',
    kind: 'revenue',
    occurredAt: '2026-07-13T10:00:00.000Z',
    identity,
    data: {},
    raw: {},
  };
}

describe('AttributionController', () => {
  it('reports contacts, attributed records and unmatched events', () => {
    const repo = new InMemoryContactsRepository();
    const matcher = new AttributionMatcher(new ContactResolver(repo));
    matcher.attribute(revenue({ deviceId: 'dev_1' }, 'evt_ok'));
    matcher.attribute(revenue({}, 'evt_orphan'));

    const state = new AttributionController(matcher, repo).state();

    expect(state.contacts).toHaveLength(1);
    expect(state.attributed).toHaveLength(1);
    expect(state.attributed[0].eventId).toBe('evt_ok');
    expect(state.unmatched).toEqual([{ eventId: 'evt_orphan', source: 'stripe' }]);
  });
});
