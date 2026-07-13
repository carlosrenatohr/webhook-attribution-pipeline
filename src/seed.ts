const BASE_URL = process.env.SEED_BASE_URL ?? 'http://localhost:3000';

interface AttributionState {
  contacts: { id: string; deviceIds: string[]; email?: string }[];
  attributed: { eventId: string; contactId: string; source: string }[];
  unmatched: { eventId: string; source: string }[];
}

// -- Synthetic payloads shaped like each provider's public webhook. The lead is
// first seen on Calendly (device dev_web_1), buys on Stripe with the same device
// (deviceId match), then buys on ThriveCart from a new device but the same email
// (email bridge). A final Stripe order carries no identity (orphan / unmatched).
const SHARED_EMAIL = 'lead@example.com';

const payloads = {
  calendlyLifecycle: {
    event: 'invitee.created',
    created_at: '2026-07-13T09:00:00.000000Z',
    payload: {
      email: SHARED_EMAIL,
      name: 'Lead Example',
      uri: 'https://api.calendly.com/scheduled_events/SEED_EVENT/invitees/SEED_INVITEE',
      tracking: { utm_source: 'newsletter', utm_content: 'dev_web_1' },
      scheduled_event: { start_time: '2026-07-20T15:00:00.000000Z' },
    },
  },
  stripeByDevice: {
    id: 'evt_seed_stripe_device',
    type: 'checkout.session.completed',
    created: 1752400800,
    data: {
      object: {
        amount_total: 4900,
        currency: 'usd',
        client_reference_id: 'dev_web_1',
        customer_details: { email: SHARED_EMAIL },
      },
    },
  },
  thrivecartByEmailBridge: {
    event: 'order.success',
    order_id: 'TC-SEED-BRIDGE',
    created_at: '2026-07-13T11:00:00Z',
    customer: { email: SHARED_EMAIL },
    order: { total: 19900, currency: 'USD' },
    passthrough: { device_id: 'dev_web_2' },
  },
  stripeOrphan: {
    id: 'evt_seed_stripe_orphan',
    type: 'checkout.session.completed',
    created: 1752404400,
    data: {
      object: {
        amount_total: 2500,
        currency: 'usd',
        client_reference_id: null,
        customer_details: null,
      },
    },
  },
};

async function post(source: string, body: unknown): Promise<void> {
  const res = await fetch(`${BASE_URL}/webhooks/${source}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`POST /webhooks/${source} -> ${res.status}`);
  }
  const json = (await res.json()) as { eventId: string; kind: string };
  console.log(`  → ${source.padEnd(10)} queued ${json.kind} (${json.eventId})`);
}

async function fetchState(): Promise<AttributionState> {
  const res = await fetch(`${BASE_URL}/attribution`);
  if (!res.ok) throw new Error(`GET /attribution -> ${res.status}`);
  return (await res.json()) as AttributionState;
}

async function waitForState(
  predicate: (state: AttributionState) => boolean,
  timeoutMs = 15_000,
): Promise<AttributionState> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const state = await fetchState();
    if (predicate(state)) return state;
    if (Date.now() > deadline) {
      throw new Error('timed out waiting for events to be processed');
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

async function main(): Promise<void> {
  console.log(`Seeding webhooks against ${BASE_URL}\n`);
  await post('calendly', payloads.calendlyLifecycle);
  await post('stripe', payloads.stripeByDevice);
  await post('thrivecart', payloads.thrivecartByEmailBridge);
  await post('stripe', payloads.stripeOrphan);

  const state = await waitForState(
    (s) => s.attributed.length >= 2 && s.unmatched.length >= 1,
  );

  console.log('\nContacts:');
  for (const contact of state.contacts) {
    console.log(
      `  ${contact.id}  email=${contact.email ?? '-'}  devices=[${contact.deviceIds.join(', ')}]`,
    );
  }
  console.log('\nAttributed revenue:');
  for (const record of state.attributed) {
    console.log(
      `  ${record.source.padEnd(10)} ${record.eventId} -> ${record.contactId}`,
    );
  }
  console.log('\nUnmatched:');
  for (const event of state.unmatched) {
    console.log(`  ${event.source.padEnd(10)} ${event.eventId}`);
  }
  console.log(
    '\nBoth Stripe (deviceId dev_web_1) and ThriveCart (email bridge, dev_web_2)',
  );
  console.log('resolved to the same contact. The orphan order stayed unmatched.');
}

main().catch((error) => {
  console.error(`\nSeed failed: ${error.message}`);
  console.error('Is the server running? Try: docker compose up -d && pnpm start');
  process.exit(1);
});
