import { MATANA_SOURCE_URL } from '$app/env/private';
import { version } from '../../package.json';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
  locale: locals.locale,
  version,
  sourceUrl: MATANA_SOURCE_URL
});
