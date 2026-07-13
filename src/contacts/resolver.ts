import { Inject, Injectable } from '@nestjs/common';
import {
  Contact,
  CONTACTS_REPOSITORY,
  ContactsRepository,
} from './contacts.repository';

@Injectable()
export class ContactResolver {
  constructor(
    @Inject(CONTACTS_REPOSITORY)
    private readonly repository: ContactsRepository,
  ) {}

  resolve(identity: { deviceId?: string; email?: string }): Contact {
    const { deviceId, email } = identity;

    let contact =
      deviceId !== undefined
        ? this.repository.findByDeviceId(deviceId)
        : undefined;
    if (!contact && email !== undefined) {
      // -- Bridge: no device match, but a known email links this device to the contact.
      contact = this.repository.findByEmail(email);
    }
    if (!contact) {
      return this.repository.create({ deviceId, email });
    }

    const deviceIds =
      deviceId !== undefined && !contact.deviceIds.includes(deviceId)
        ? [...contact.deviceIds, deviceId]
        : contact.deviceIds;
    return this.repository.save({
      ...contact,
      deviceIds,
      email: contact.email ?? email,
    });
  }
}
