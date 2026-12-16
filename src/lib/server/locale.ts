import { defaultLocale, isListedLocale } from '#lib/i18n.ts';
import type { ListedLocale } from '#lib/i18n.ts';

export const chessEasterEggCookie = 'matana_chess_easter_egg';

export function browserLocale(header: string | null): ListedLocale {
  let preferred: ListedLocale = defaultLocale;
  let bestQuality = 0;

  for (const entry of (header ?? '').split(',')) {
    const [range, weight] = entry.trim().toLowerCase().split(';');
    const language = range.trim().split('-')[0];
    const quality = weight === undefined ? 1 : Number(weight.trim().replace(/^q=/, ''));

    if (isListedLocale(language) && quality > bestQuality && quality <= 1) {
      preferred = language;
      bestQuality = quality;
    }
  }

  return preferred;
}
