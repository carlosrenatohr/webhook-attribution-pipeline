import { IsIn } from 'class-validator';
import { EVENT_SOURCES, EventSource } from '../events/envelope';

export class WebhookParamsDto {
  @IsIn([...EVENT_SOURCES])
  source!: EventSource;
}
