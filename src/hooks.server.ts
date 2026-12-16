import { building } from '$app/env';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { db } from '#lib/server/db.ts';

export const init: ServerInit = () => {
  if (!building) db();
};

export const handle: Handle = async ({ event, resolve }) => {
  if (event.url.pathname === '/ticket' || event.url.pathname.startsWith('/round/')) {
    event.setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'strict-origin' });
  }
  return resolve(event);
};
