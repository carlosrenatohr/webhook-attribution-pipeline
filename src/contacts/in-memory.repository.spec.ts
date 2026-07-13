import { InMemoryContactsRepository } from './in-memory.repository';

describe('InMemoryContactsRepository', () => {
  let repo: InMemoryContactsRepository;

  beforeEach(() => {
    repo = new InMemoryContactsRepository();
  });

  it('creates a contact with a generated id', () => {
    const contact = repo.create({ deviceId: 'dev_1', email: 'a@example.com' });
    expect(contact.id).toBe('contact_1');
    expect(contact.deviceIds).toEqual(['dev_1']);
    expect(contact.email).toBe('a@example.com');
  });

  it('finds by deviceId and by email', () => {
    const created = repo.create({ deviceId: 'dev_1', email: 'a@example.com' });
    expect(repo.findByDeviceId('dev_1')?.id).toBe(created.id);
    expect(repo.findByEmail('a@example.com')?.id).toBe(created.id);
    expect(repo.findByDeviceId('missing')).toBeUndefined();
  });

  it('upserts on save without duplicating', () => {
    const created = repo.create({ deviceId: 'dev_1' });
    repo.save({ ...created, deviceIds: ['dev_1', 'dev_2'] });
    expect(repo.all()).toHaveLength(1);
    expect(repo.findByDeviceId('dev_2')?.id).toBe(created.id);
  });

  it('returns clones so callers cannot mutate stored state', () => {
    const created = repo.create({ deviceId: 'dev_1' });
    created.deviceIds.push('dev_hacked');
    expect(repo.findByDeviceId('dev_hacked')).toBeUndefined();
  });
});
