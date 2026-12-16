import { messages } from '#lib/i18n.ts';
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { field, readBudget, validDate } from '#lib/server/forms.ts';
import { createRound, listLegacyRounds } from '#lib/server/rounds.ts';
import { legacySessionId } from '#lib/server/legacy-session.ts';
import { adminPath, isLinkKey, issueAdminKey, newLinkKey } from '#lib/server/link-keys.ts';
import type { Actions, PageServerLoad } from './$types';

const roundIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const load: PageServerLoad = ({ cookies, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const session = legacySessionId(cookies);
  return {
    rounds: session ? listLegacyRounds(session) : [],
    roundId: randomUUID(),
    requestNonce: newLinkKey()
  };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const t = messages[locals.locale];
    const form = await request.formData();
    const submittedId = field(form, 'roundId');
    const roundId = roundIdPattern.test(submittedId) ? submittedId : randomUUID();
    const submittedNonce = field(form, 'requestNonce');
    const requestNonce = isLinkKey(submittedNonce) ? submittedNonce : newLinkKey();
    const name = field(form, 'name');
    const date = field(form, 'date');
    const budget = readBudget(form);
    const values = { name, date, roundId, requestNonce, ...budget.values };

    if (!name || name.length > 80) {
      return fail(400, { message: t.invalidRoundName, values });
    }
    if (budget.error) return fail(400, { message: t[budget.error], values });
    if (date && !validDate(date)) {
      return fail(400, { message: t.invalidExchangeDate, values });
    }

    const adminKey = issueAdminKey('create', roundId, requestNonce);
    const result = createRound(roundId, adminKey, name, budget.min, budget.max, date || null);
    if (result === 'full') return fail(503, { message: t.roundLimit, values });
    if (result === 'conflict') {
      return fail(409, {
        message: t.expiredHomeForm,
        values: { ...values, roundId: randomUUID(), requestNonce: newLinkKey() }
      });
    }
    redirect(303, adminPath(roundId, adminKey));
  }
};
