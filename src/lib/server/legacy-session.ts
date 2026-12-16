import type { Cookies } from '@sveltejs/kit';
import { db } from './db';
import { hashLinkKey, isLinkKey } from './link-keys';

export function legacySessionId(cookies: Cookies): string | undefined {
  const token = cookies.get('matana_session');
  if (!token || !isLinkKey(token)) return undefined;

  return db().prepare(`
    SELECT id FROM browser_sessions WHERE token_hash = ? AND expires_at > ?
  `).get(hashLinkKey(token), Date.now())?.id as string | undefined;
}
