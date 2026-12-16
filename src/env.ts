import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  DATABASE_PATH: { schema: (value) => value ?? 'data/matana.sqlite' },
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
