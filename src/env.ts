import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  DATABASE_PATH: { schema: (value) => value ?? 'data/matana.sqlite' }
});
