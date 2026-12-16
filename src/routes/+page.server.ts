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
  default: async ({ request }) => {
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
      return fail(400, { message: 'Gib einen Rundennamen mit höchstens 80 Zeichen ein.', values });
    }
    if ('message' in budget) return fail(400, { message: budget.message, values });
    if (date && !validDate(date)) {
      return fail(400, { message: 'Gib einen gültigen Bescherungstermin ein.', values });
    }

    const adminKey = issueAdminKey('create', roundId, requestNonce);
    if (!createRound(roundId, adminKey, name, budget.min, budget.max, date || null)) {
      return fail(409, {
        message: 'Das Formular ist abgelaufen. Bitte lade die Startseite neu.',
        values: { ...values, roundId: randomUUID(), requestNonce: newLinkKey() }
      });
    }
    redirect(303, adminPath(roundId, adminKey));
  }
};
