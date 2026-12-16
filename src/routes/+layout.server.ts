import { MATANA_SOURCE_URL } from '$app/env/private';
import { chessEasterEggCookie } from '#lib/server/locale.ts';
import { version } from '../../package.json';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies, locals }) => {
  const playChessEasterEgg = locals.locale === 'tr' && cookies.get(chessEasterEggCookie) === '1';
  if (playChessEasterEgg) cookies.delete(chessEasterEggCookie, { path: '/' });

  return { locale: locals.locale, version, sourceUrl: MATANA_SOURCE_URL, playChessEasterEgg };
};
