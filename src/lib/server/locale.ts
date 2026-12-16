import { defaultLocale, isLocale } from '#lib/i18n.ts';
import type { Locale } from '#lib/i18n.ts';

export function browserLocale(header: string | null): Locale {
  let preferred = defaultLocale;
  let bestQuality = 0;

  for (const entry of (header ?? '').split(',')) {
    const [range, weight] = entry.trim().toLowerCase().split(';');
    const language = range.trim().split('-')[0];
    const quality = weight === undefined ? 1 : Number(weight.trim().replace(/^q=/, ''));

    if (isLocale(language) && quality > bestQuality && quality <= 1) {
      preferred = language;
      bestQuality = quality;
    }
  }

  return preferred;
}
