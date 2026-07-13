import { ExternalEventEnvelope } from '../envelope';

export function buildIdentity(
  deviceId?: string | null,
  email?: string | null,
): ExternalEventEnvelope['identity'] {
  const identity: ExternalEventEnvelope['identity'] = {};
  if (deviceId) identity.deviceId = deviceId;
  if (email) identity.email = email;
  return identity;
}
