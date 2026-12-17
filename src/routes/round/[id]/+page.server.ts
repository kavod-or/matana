import { messages } from '#lib/i18n.ts';
import { error, fail, redirect } from '@sveltejs/kit';
import { field, readBudget } from '#lib/server/forms.ts';
import {
  adminRound, changeExcludedPair, drawRound, excludedPairs, legacyRoundName, participants,
  removeParticipant, saveInvitationTemplate, saveParticipant, setBudget, ticketLinks
} from '#lib/server/rounds.ts';
import { legacySessionId } from '#lib/server/legacy-session.ts';
import { adminPath } from '#lib/server/link-keys.ts';
import type { Actions, PageServerLoad } from './$types';

function authorizedRound(id: string, url: URL) {
  const key = url.searchParams.get('key') ?? '';
  const round = adminRound(id, key);
  if (!round) error(404, {
    message: 'Round unavailable',
    detail: 'needAdminLink'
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
    exclusions: round.drawn_at ? [] : excludedPairs(round.id),
    links: round.drawn_at ? ticketLinks(round.id, url.origin) : []
  };
};

function exclusionAction(add: boolean): Actions[string] {
  return async ({ params, url, request, locals }) => {
    const { round } = authorizedRound(params.id, url);
    const form = await request.formData();
    const message = changeExcludedPair(round.id, field(form, 'first'), field(form, 'second'), add);
    if (message) return fail(400, { action: 'exclusion', message: messages[locals.locale][message] });
    return { action: 'exclusion', saved: true };
  };
}

export const actions: Actions = {
  invitation: async ({ params, url, request, locals }) => {
    const { round } = authorizedRound(params.id, url);
    const form = await request.formData();
    const t = messages[locals.locale];
    const reset = field(form, 'intent') === 'reset';
    const template = field(form, 'template').replace(/\r\n?/g, '\n');

    if (!reset && template.length > 2000) {
      return fail(400, { action: 'invitation', message: t.invitationTooLong });
    }
    if (!reset && !template.includes('{link}')) {
      return fail(400, { action: 'invitation', message: t.invitationLinkRequired, template });
    }
    if (!saveInvitationTemplate(round.id, reset ? null : template)) {
      error(404, { message: 'Round unavailable', detail: 'needAdminLink' });
    }
    return { action: 'invitation', saved: true };
  },
  budget: async ({ params, url, request, locals }) => {
    const { round } = authorizedRound(params.id, url);
    const budget = readBudget(await request.formData());
    const message = budget.error
      ? budget.error
      : setBudget(round.id, budget.min, budget.max);

    if (message) return fail(400, { action: 'budget', message: messages[locals.locale][message], values: budget.values });
    return { action: 'budget', saved: true };
  },
  add: async ({ params, url, request, locals }) => {
    const { round } = authorizedRound(params.id, url);
    const name = field(await request.formData(), 'name');
    const message = saveParticipant(round.id, name);
    if (message) return fail(400, { action: 'add', message: messages[locals.locale][message], name });
    return { action: 'add', saved: true };
  },
  rename: async ({ params, url, request, locals }) => {
    const { round } = authorizedRound(params.id, url);
    const form = await request.formData();
    const id = field(form, 'id');
    const name = field(form, 'name');
    const message = saveParticipant(round.id, name, id);
    if (message) return fail(400, { action: 'rename', message: messages[locals.locale][message], id, name });
    return { action: 'rename', saved: true, id };
  },
  remove: async ({ params, url, request, locals }) => {
    const { round } = authorizedRound(params.id, url);
    const id = field(await request.formData(), 'id');
    const message = removeParticipant(round.id, id);
    if (message) return fail(400, { action: 'remove', message: messages[locals.locale][message], id });
    return { action: 'remove', saved: true };
  },
  exclude: exclusionAction(true),
  include: exclusionAction(false),
  draw: ({ params, url, locals }) => {
    const { round, key } = authorizedRound(params.id, url);
    const message = drawRound(round.id);
    if (message) return fail(400, { action: 'draw', message: messages[locals.locale][message] });
    redirect(303, adminPath(round.id, key));
  }
};
