import { messages } from '#lib/i18n.ts';
import type { Locale } from '#lib/i18n.ts';

const formatLocale = { de: 'de-DE', en: 'en-GB', tr: 'tr-TR' };

export function budgetInputLabel(cents: number, locale: Locale) {
  return new Intl.NumberFormat(formatLocale[locale], { useGrouping: false, maximumFractionDigits: 2 })
    .format(cents / 100);
}

function amountLabel(cents: number, locale: Locale) {
  return new Intl.NumberFormat(formatLocale[locale], {
    style: 'currency', currency: 'EUR', maximumFractionDigits: cents % 100 === 0 ? 0 : 2
  }).format(cents / 100);
}

export function budgetLabel(min: number, max: number, locale: Locale) {
  const maximum = amountLabel(max, locale);
  if (min === max) return maximum;
  if (min === 0) return messages[locale].upTo + ' ' + maximum;
  return amountLabel(min, locale) + ' – ' + maximum;
}

export function dateLabel(date: string, locale: Locale, browserLanguages: readonly string[] = []) {
  const preferredLocales = [...browserLanguages, formatLocale[locale]];
  // A stored exchange date is a calendar day. UTC preserves its fields in every browser time zone.
  return new Intl.DateTimeFormat(preferredLocales, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(date + 'T00:00:00Z')
  );
}

export function formatInvitation(template: string, values: { name: string; date: string; budget: string; link: string }) {
  return template.replace(/\{(name|date|budget|link)\}/g,
    (_, key: keyof typeof values) => values[key]);
}
