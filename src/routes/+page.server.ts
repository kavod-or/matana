import { messages } from '#lib/i18n.ts';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { field, readBudget, validDate } from '#lib/server/forms.ts';
import { createRound, listLegacyRounds } from '#lib/server/rounds.ts';
import { legacySessionId } from '#lib/server/legacy-session.ts';
import { adminPath, isLinkKey, issueAdminKey, newLinkKey, signRoundForm } from '#lib/server/link-keys.ts';
import type { Actions, PageServerLoad } from './$types';

const roundIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function newRoundForm() {
  const roundId = randomUUID();
  const requestNonce = newLinkKey();
  return { roundId, requestNonce, signature: signRoundForm(roundId, requestNonce) };
}

export const load: PageServerLoad = ({ cookies, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const session = legacySessionId(cookies);
  return {
    rounds: session ? listLegacyRounds(session) : [],
    ...newRoundForm()
  };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const t = messages[locals.locale];
    const form = await request.formData();
    const roundId = field(form, 'roundId');
    const requestNonce = field(form, 'requestNonce');
    const signature = field(form, 'signature');
    const name = field(form, 'name');
    const date = field(form, 'date');
    const budget = readBudget(form);
    const values = { name, date, roundId, requestNonce, signature, ...budget.values };

    if (!roundIdPattern.test(roundId) || !isLinkKey(requestNonce) || !isLinkKey(signature) ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(signRoundForm(roundId, requestNonce)))) {
      return fail(400, { message: t.expiredHomeForm, values: { ...values, ...newRoundForm() } });
    }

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
        values: { ...values, ...newRoundForm() }
      });
    }
    redirect(303, adminPath(roundId, adminKey));
  }
};
