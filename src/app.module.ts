import { Module } from '@nestjs/common';
import { AttributionModule } from './attribution/attribution.module';
import { WebhooksModule } from './webhooks/webhooks.module';

@Module({
  imports: [WebhooksModule, AttributionModule],
})
export class AppModule {}
