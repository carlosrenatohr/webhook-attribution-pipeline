import { buildIdentity } from './build-identity';

describe('buildIdentity', () => {
  it('includes both fields when present', () => {
    expect(buildIdentity('dev_1', 'a@example.com')).toEqual({
      deviceId: 'dev_1',
      email: 'a@example.com',
    });
  });

  it('omits absent fields rather than setting undefined', () => {
    expect(buildIdentity(undefined, 'a@example.com')).toEqual({
      email: 'a@example.com',
    });
    expect(buildIdentity('dev_1', null)).toEqual({ deviceId: 'dev_1' });
  });

  it('treats null and empty string as absent', () => {
    expect(buildIdentity(null, '')).toEqual({});
  });
});
