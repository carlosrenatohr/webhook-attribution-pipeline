import { Module } from '@nestjs/common';
import { ContactsModule } from '../contacts/contacts.module';
import { AttributionMatcher } from './matcher';

@Module({
  imports: [ContactsModule],
  providers: [AttributionMatcher],
  exports: [AttributionMatcher],
})
export class AttributionModule {}
