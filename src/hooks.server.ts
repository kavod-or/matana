import { building } from '$app/env';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { isLocale, localeCookie } from '#lib/i18n.ts';
import { db } from '#lib/server/db.ts';
import { browserLocale } from '#lib/server/locale.ts';

export const init: ServerInit = () => {
  if (!building) db();
};

export const handle: Handle = async ({ event, resolve }) => {
  const preference = event.cookies.get(localeCookie);
  const locale = isLocale(preference) ? preference : browserLocale(event.request.headers.get('accept-language'));
  event.locals.locale = locale;
  if (event.url.pathname !== '/health') {
    event.setHeaders({ vary: 'Accept-Language, Cookie' });
  }
  if (event.url.pathname === '/ticket' || event.url.pathname.startsWith('/round/')) {
    event.setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'strict-origin' });
  }
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%matana.lang%', locale)
  });
};
