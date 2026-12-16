import { error, fail, redirect } from '@sveltejs/kit';
import { field, readBudget } from '#lib/server/forms.ts';
import {
  adminRound, drawRound, legacyRoundName, participants, removeParticipant, saveParticipant, setBudget, ticketLinks
} from '#lib/server/rounds.ts';
import { legacySessionId } from '#lib/server/legacy-session.ts';
import { adminPath } from '#lib/server/link-keys.ts';
import type { Actions, PageServerLoad } from './$types';

function authorizedRound(id: string, url: URL) {
  const key = url.searchParams.get('key') ?? '';
  const round = adminRound(id, key);
  if (!round) error(404, {
    message: 'Round unavailable',
    detail: 'Öffne zur Verwaltung den vollständigen Admin-Link.'
  });
  return { round, key };
}

export const load: PageServerLoad = ({ params, cookies, url }) => {
  if (!url.searchParams.has('key')) {
    const session = legacySessionId(cookies);
    if (session && legacyRoundName(params.id, session)) redirect(303, url.pathname + '/claim');
  }
  const { round, key } = authorizedRound(params.id, url);
  return {
    round,
    adminUrl: new URL(adminPath(round.id, key), url.origin).href,
    participants: round.drawn_at ? [] : participants(round.id),
    links: round.drawn_at ? ticketLinks(round.id, url.origin) : []
  };
};

export const actions: Actions = {
  budget: async ({ params, url, request }) => {
    const { round } = authorizedRound(params.id, url);
    const budget = readBudget(await request.formData());
    const message = 'message' in budget
      ? budget.message
      : setBudget(round.id, budget.min, budget.max);

    if (message) return fail(400, { action: 'budget', message, values: budget.values });
    return { action: 'budget', saved: true };
  },
  add: async ({ params, url, request }) => {
    const { round } = authorizedRound(params.id, url);
    const name = field(await request.formData(), 'name');
    const message = saveParticipant(round.id, name);
    if (message) return fail(400, { action: 'add', message, name });
    return { action: 'add', saved: true };
  },
  rename: async ({ params, url, request }) => {
    const { round } = authorizedRound(params.id, url);
    const form = await request.formData();
    const id = field(form, 'id');
    const name = field(form, 'name');
    const message = saveParticipant(round.id, name, id);
    if (message) return fail(400, { action: 'rename', message, id, name });
    return { action: 'rename', saved: true, id };
  },
  remove: async ({ params, url, request }) => {
    const { round } = authorizedRound(params.id, url);
    const id = field(await request.formData(), 'id');
    const message = removeParticipant(round.id, id);
    if (message) return fail(400, { action: 'remove', message, id });
    return { action: 'remove', saved: true };
  },
  draw: ({ params, url }) => {
    const { round, key } = authorizedRound(params.id, url);
    const message = drawRound(round.id);
    if (message) return fail(400, { action: 'draw', message });
    redirect(303, adminPath(round.id, key));
  }
};
