import { error, fail } from '@sveltejs/kit';
import { saveGiftIdeas, ticketFor } from '#lib/server/rounds.ts';
import type { Actions, PageServerLoad } from './$types';

const giftIdeasLimit = 2000;

function invalidTicket(): never {
  error(404, {
    message: 'Invalid ticket link',
    detail: 'Dieser Loslink ist ungültig.'
  });
}

export const load: PageServerLoad = ({ url }) => {
  const ticket = ticketFor(url.searchParams.get('key') ?? '');
  if (!ticket) invalidTicket();
  return { ticket, giftIdeasLimit };
};

export const actions: Actions = {
  default: async ({ request, url }) => {
    const form = await request.formData();
    const value = form.get('giftIdeas');
    if (typeof value !== 'string') {
      return fail(400, { message: 'Das Feld für Geschenkideen fehlt.' });
    }

    const giftIdeas = value.replace(/\r\n?/g, '\n').trim();
    if (giftIdeas.length > giftIdeasLimit) {
      return fail(400, { message: `Die Geschenkideen dürfen höchstens ${giftIdeasLimit} Zeichen lang sein.` });
    }

    if (!saveGiftIdeas(url.searchParams.get('key') ?? '', giftIdeas)) invalidTicket();
    return { saved: true };
  }
};
