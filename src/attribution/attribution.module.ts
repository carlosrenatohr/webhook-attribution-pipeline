import { Module } from '@nestjs/common';
import { ContactsModule } from '../contacts/contacts.module';
import { AttributionController } from './attribution.controller';
import { AttributionMatcher } from './matcher';

@Module({
  imports: [ContactsModule],
  controllers: [AttributionController],
  providers: [AttributionMatcher],
  exports: [AttributionMatcher],
})
export class AttributionModule {}
