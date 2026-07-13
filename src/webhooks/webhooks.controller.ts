import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { WebhookParamsDto } from './webhook-params.dto';
import { WebhooksService } from './webhooks.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly service: WebhooksService) {}

  @Post(':source')
  @HttpCode(202)
  async ingest(
    @Param() params: WebhookParamsDto,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.ingest(params.source, body);
  }
}
