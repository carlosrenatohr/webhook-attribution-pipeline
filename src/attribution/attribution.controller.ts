import { Controller, Get, Inject } from '@nestjs/common';
import {
  CONTACTS_REPOSITORY,
  ContactsRepository,
} from '../contacts/contacts.repository';
import { AttributionMatcher } from './matcher';

@Controller('attribution')
export class AttributionController {
  constructor(
    private readonly matcher: AttributionMatcher,
    @Inject(CONTACTS_REPOSITORY)
    private readonly contacts: ContactsRepository,
  ) {}

  @Get()
  state() {
    return {
      contacts: this.contacts.all(),
      attributed: this.matcher.getRecords(),
      unmatched: this.matcher
        .getUnmatched()
        .map((event) => ({ eventId: event.eventId, source: event.source })),
    };
  }
}
