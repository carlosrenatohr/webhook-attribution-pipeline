import { Injectable } from '@nestjs/common';
import { Contact, ContactsRepository } from './contacts.repository';

@Injectable()
export class InMemoryContactsRepository implements ContactsRepository {
  private readonly store = new Map<string, Contact>();
  private seq = 0;

  findByDeviceId(deviceId: string): Contact | undefined {
    for (const contact of this.store.values()) {
      if (contact.deviceIds.includes(deviceId)) return this.clone(contact);
    }
    return undefined;
  }

  findByEmail(email: string): Contact | undefined {
    for (const contact of this.store.values()) {
      if (contact.email === email) return this.clone(contact);
    }
    return undefined;
  }

  create(input: { deviceId?: string; email?: string }): Contact {
    const contact: Contact = {
      id: `contact_${++this.seq}`,
      deviceIds: input.deviceId ? [input.deviceId] : [],
      email: input.email,
    };
    this.store.set(contact.id, contact);
    return this.clone(contact);
  }

  save(contact: Contact): Contact {
    this.store.set(contact.id, this.clone(contact));
    return this.clone(contact);
  }

  all(): Contact[] {
    return [...this.store.values()].map((contact) => this.clone(contact));
  }

  private clone(contact: Contact): Contact {
    return { ...contact, deviceIds: [...contact.deviceIds] };
  }
}
