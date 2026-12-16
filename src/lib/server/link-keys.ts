import { createHash, createHmac, randomBytes } from 'node:crypto';
import { db } from './db';

export function newLinkKey() {
  return randomBytes(32).toString('base64url');
}

export function isLinkKey(key: string) {
  return /^[\w-]{43}$/.test(key);
}

export function hashLinkKey(key: string) {
  return createHash('sha256').update(key).digest('hex');
}

function deriveKey(purpose: 'create' | 'claim' | 'round-form', roundId: string, nonce: string) {
  const { secret } = db().prepare('SELECT secret FROM admin_link_issuer WHERE id = 1')
    .get() as { secret: Uint8Array };

  return createHmac('sha256', secret).update(JSON.stringify([purpose, roundId, nonce])).digest('base64url');
}

export function issueAdminKey(purpose: 'create' | 'claim', roundId: string, nonce: string) {
  return deriveKey(purpose, roundId, nonce);
}

export function signRoundForm(roundId: string, nonce: string) {
  return deriveKey('round-form', roundId, nonce);
}

export function adminPath(id: string, key: string) {
  return '/round/' + id + '?key=' + key;
}
