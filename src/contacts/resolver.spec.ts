import { InMemoryContactsRepository } from './in-memory.repository';
import { ContactResolver } from './resolver';

describe('ContactResolver', () => {
  let repo: InMemoryContactsRepository;
  let resolver: ContactResolver;

  beforeEach(() => {
    repo = new InMemoryContactsRepository();
    resolver = new ContactResolver(repo);
  });

  it('creates a new contact when nothing matches', () => {
    const contact = resolver.resolve({ deviceId: 'dev_1', email: 'a@example.com' });
    expect(repo.all()).toHaveLength(1);
    expect(contact.deviceIds).toEqual(['dev_1']);
  });

  it('resolves to the same contact on a repeated deviceId', () => {
    const first = resolver.resolve({ deviceId: 'dev_1' });
    const second = resolver.resolve({ deviceId: 'dev_1', email: 'a@example.com' });
    expect(second.id).toBe(first.id);
    expect(repo.all()).toHaveLength(1);
    expect(second.email).toBe('a@example.com');
  });

  it('bridges a new deviceId onto an existing contact via email', () => {
    const first = resolver.resolve({ deviceId: 'dev_1', email: 'a@example.com' });
    const bridged = resolver.resolve({ deviceId: 'dev_2', email: 'a@example.com' });
    expect(bridged.id).toBe(first.id);
    expect(bridged.deviceIds).toEqual(['dev_1', 'dev_2']);
    expect(repo.all()).toHaveLength(1);
  });

  it('gives deviceId precedence over email', () => {
    const byDevice = resolver.resolve({ deviceId: 'dev_1', email: 'a@example.com' });
    resolver.resolve({ deviceId: 'dev_2', email: 'b@example.com' });
    const resolved = resolver.resolve({ deviceId: 'dev_1', email: 'b@example.com' });
    expect(resolved.id).toBe(byDevice.id);
  });
});
