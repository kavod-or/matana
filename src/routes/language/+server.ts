import { redirect } from '@sveltejs/kit';
import { isListedLocale, localeCookie } from '#lib/i18n.ts';
import { chessEasterEggCookie } from '#lib/server/locale.ts';
import type { RequestHandler } from './$types';

const switchCookie = 'matana_language_switches';
const switchWindowMs = 5_000;

export const POST: RequestHandler = async ({ request, cookies, locals, setHeaders, url }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const form = await request.formData();
  const selection = form.get('locale');
  if (isListedLocale(selection) && selection !== locals.locale) {
    const cookieOptions = {
      path: '/',
      httpOnly: true,
      secure: url.protocol === 'https:',
      sameSite: 'lax' as const
    };
    const now = Date.now();
    const [started, count] = (cookies.get(switchCookie) ?? '').split(':').map(Number);
    const withinWindow = started <= now && now - started < switchWindowMs && (count === 1 || count === 2);
    const switches = withinWindow ? count + 1 : 1;
    const unlocked = locals.locale !== 'tr' && switches === 3;

    if (unlocked || locals.locale === 'tr') {
      cookies.delete(switchCookie, cookieOptions);
    } else {
      cookies.set(switchCookie, `${withinWindow ? started : now}:${switches}`, {
        ...cookieOptions,
        maxAge: switchWindowMs / 1000
      });
    }

    cookies.set(localeCookie, unlocked ? 'tr' : selection, {
      ...cookieOptions,
      maxAge: 365 * 24 * 60 * 60
    });
    if (unlocked) cookies.set(chessEasterEggCookie, '1', { ...cookieOptions, maxAge: 30 });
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
