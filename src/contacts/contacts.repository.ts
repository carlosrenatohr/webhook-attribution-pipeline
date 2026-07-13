export interface Contact {
  id: string;
  deviceIds: string[];
  email?: string;
}

export interface ContactsRepository {
  findByDeviceId(deviceId: string): Contact | undefined;
  findByEmail(email: string): Contact | undefined;
  create(input: { deviceId?: string; email?: string }): Contact;
  save(contact: Contact): Contact;
  all(): Contact[];
}

export const CONTACTS_REPOSITORY = Symbol('CONTACTS_REPOSITORY');
