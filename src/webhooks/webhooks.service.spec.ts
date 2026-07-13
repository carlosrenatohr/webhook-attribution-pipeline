import { BadRequestException } from '@nestjs/common';
import { ExternalEventEnvelope } from '../events/envelope';
import { EventRouter } from '../queue/event-router';
import { WebhooksService } from './webhooks.service';
import stripeFixture from '../events/adapters/__fixtures__/stripe.json';

describe('WebhooksService', () => {
  let routed: ExternalEventEnvelope[];
  let service: WebhooksService;

  beforeEach(() => {
    routed = [];
    const router = {
      route: (envelope: ExternalEventEnvelope) => {
        routed.push(envelope);
        return Promise.resolve();
      },
    } as EventRouter;
    service = new WebhooksService(router);
  });

  it('adapts a valid payload and routes the envelope', async () => {
    const result = await service.ingest('stripe', stripeFixture);

    expect(result).toEqual({
      eventId: 'evt_1PmSyntheticStripe001',
      source: 'stripe',
      kind: 'revenue',
      status: 'queued',
    });
    expect(routed).toHaveLength(1);
    expect(routed[0].identity).toEqual({
      deviceId: 'dev_stripe_abc',
      email: 'buyer@example.com',
    });
  });

  it('rejects a malformed payload without routing', async () => {
    await expect(service.ingest('stripe', { garbage: true })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(routed).toHaveLength(0);
  });

  it('rejects an unsupported source without routing', async () => {
    await expect(
      service.ingest('paypal' as never, {}),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(routed).toHaveLength(0);
  });
});
