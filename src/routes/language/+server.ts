import { redirect } from '@sveltejs/kit';
import { isLocale, localeCookie } from '#lib/i18n.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies, setHeaders, url }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const form = await request.formData();
  const locale = form.get('locale');
  if (isLocale(locale)) {
    cookies.set(localeCookie, locale, {
      path: '/',
      httpOnly: true,
      secure: url.protocol === 'https:',
      sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60
    });
  }

  const returnTo = form.get('returnTo');
  const destination = typeof returnTo === 'string' && returnTo.startsWith('/')
    ? URL.parse(returnTo, url.origin)
    : null;
  if (destination?.origin === url.origin && !destination.pathname.startsWith('//')) {
    redirect(303, destination.pathname + destination.search);
  }
  redirect(303, '/');
};
