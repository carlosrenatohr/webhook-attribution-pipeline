import { ADAPTERS } from './index';
import { EVENT_SOURCES } from '../envelope';
import stripeFixture from './__fixtures__/stripe.json';
import calendlyFixture from './__fixtures__/calendly.json';
import thrivecartFixture from './__fixtures__/thrivecart.json';

describe('ADAPTERS registry', () => {
  it('has an adapter for every event source', () => {
    for (const source of EVENT_SOURCES) {
      expect(typeof ADAPTERS[source]).toBe('function');
    }
  });

  it('each adapter stamps its own source onto the envelope', () => {
    expect(ADAPTERS.stripe(stripeFixture).source).toBe('stripe');
    expect(ADAPTERS.calendly(calendlyFixture).source).toBe('calendly');
    expect(ADAPTERS.thrivecart(thrivecartFixture).source).toBe('thrivecart');
  });
});
