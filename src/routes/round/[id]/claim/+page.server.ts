import { messages } from '#lib/i18n.ts';
import { error, fail, redirect } from '@sveltejs/kit';
import { field } from '#lib/server/forms.ts';
import { legacySessionId } from '#lib/server/legacy-session.ts';
import { adminPath, isLinkKey, issueAdminKey, newLinkKey } from '#lib/server/link-keys.ts';
import { adminRound, claimLegacyRound, legacyRoundName } from '#lib/server/rounds.ts';
import type { Actions, PageServerLoad } from './$types';

function claimUnavailable(): never {
  error(404, {
    message: 'Legacy round claim unavailable',
    detail: 'needLegacyBrowser'
  });
}

export const load: PageServerLoad = ({ params, cookies }) => {
  const session = legacySessionId(cookies);
  const name = session && legacyRoundName(params.id, session);
  if (!name) claimUnavailable();
  return { name, requestNonce: newLinkKey() };
};

export const actions: Actions = {
  default: async ({ params, cookies, request, locals }) => {
    const requestNonce = field(await request.formData(), 'requestNonce');
    if (!isLinkKey(requestNonce)) {
      return fail(400, { message: messages[locals.locale].expiredForm });
    }

    const key = issueAdminKey('claim', params.id, requestNonce);
    const session = legacySessionId(cookies);
    if ((session && claimLegacyRound(params.id, session, key)) || adminRound(params.id, key)) {
      redirect(303, adminPath(params.id, key));
    }
    claimUnavailable();
  }
};
