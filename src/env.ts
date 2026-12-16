import { defineEnvVars } from '@sveltejs/kit/env';

function nonNegativeLimit(value: string | undefined, fallback: number, name: string) {
  const limit = Number(value ?? fallback);
  if (!Number.isSafeInteger(limit) || limit < 0) {
    throw new Error(name + ' must be a non-negative integer.');
  }
  return limit;
}

export const variables = defineEnvVars({
  DATABASE_PATH: { schema: (value) => value ?? 'data/matana.sqlite' },
  MATANA_ROUND_LIMIT: { schema: (value) => nonNegativeLimit(value, 1000, 'MATANA_ROUND_LIMIT') },
  MATANA_PARTICIPANT_LIMIT: { schema: (value) => nonNegativeLimit(value, 100, 'MATANA_PARTICIPANT_LIMIT') },
  MATANA_SOURCE_URL: {
    schema: (value) => {
      const url = URL.parse(value?.trim() || 'https://github.com/kavod-or/matana');
      if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
        throw new Error('MATANA_SOURCE_URL must be an HTTP(S) URL without credentials.');
      }
      return url.href;
    }
  }
});
