import { Module } from '@nestjs/common';
import { CONTACTS_REPOSITORY } from './contacts.repository';
import { InMemoryContactsRepository } from './in-memory.repository';
import { ContactResolver } from './resolver';

@Module({
  providers: [
    { provide: CONTACTS_REPOSITORY, useClass: InMemoryContactsRepository },
    ContactResolver,
  ],
  exports: [ContactResolver, CONTACTS_REPOSITORY],
})
export class ContactsModule {}
