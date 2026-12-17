import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { messages } from '../src/lib/i18n.ts';
import { participantId, testApp, ticketLinks } from './app.mjs';

const en = messages.en;

test('matana features with a fresh database', async (t) => {
  const { request, roundForm, createRound } = await testApp(t, {
    env: { MATANA_ROUND_LIMIT: '5', MATANA_PARTICIPANT_LIMIT: '4' }
  });

  await t.test('renders the home features, footer, and supported browser languages', async () => {
    const health = await request('/health');
    assert.deepEqual(JSON.parse(health.html), { status: 'ok' });
    for (const language of ['en', 'de']) {
      const { html } = await request('/', { headers: { 'accept-language': language } });
      assert.ok(html.includes('<html lang="' + language + '">'));
      for (const feature of messages[language].features) assert.ok(html.includes(feature), feature);
      assert.match(html, /href="https:\/\/source\.example\/matana"/);
      assert.match(html, /Powered by matana v\d+\.\d+\.\d+/);
      assert.ok(html.includes(messages[language].openGift));
    }
    const { html } = await request('/', { headers: { 'accept-language': 'tr, fr' } });
    assert.match(html, /<html lang="en">/);
  });

  await t.test('remembers language, unlocks Turkish and renders the chess scene once', async () => {
    const cookies = new Map();
    const updateCookies = (headers) => {
      for (const cookie of headers.getSetCookie()) {
        const [pair] = cookie.split(';');
        const separator = pair.indexOf('=');
        const name = pair.slice(0, separator);
        const value = pair.slice(separator + 1);
        if (value) cookies.set(name, pair);
        else cookies.delete(name);
      }
    };
    const headers = () => ({ cookie: [...cookies.values()].join('; ') });
    const switchTo = async (locale, returnTo) => {
      const response = await request('/language', { data: { locale, returnTo }, headers: headers(), status: 303 });
      updateCookies(response.headers);
      return response.headers.get('location');
    };

    assert.equal(await switchTo('tr', '//other.example/'), '/');
    assert.equal(cookies.size, 0);
    assert.equal(await switchTo('de', '/?from=language'), '/?from=language');
    assert.match((await request('/', { headers: headers() })).html, /<html lang="de">/);
    await switchTo('en', '/');
    await switchTo('de', '/');
    const unlocked = await request('/', { headers: headers() });
    assert.match(unlocked.html, /<html lang="tr">/);
    assert.match(unlocked.html, /class="chess-scene[ "]/);
    updateCookies(unlocked.headers);
    assert.doesNotMatch((await request('/', { headers: headers() })).html, /class="chess-scene[ "]/);
  });

  await t.test('validates creation and keeps a repeated submission idempotent', async () => {
    const form = await roundForm();
    for (const [overrides, message] of [
      [{ name: '' }, en.invalidRoundName],
      [{ name: 'x'.repeat(81) }, en.invalidRoundName],
      [{ date: '2028-02-30' }, en.invalidExchangeDate],
      [{ budgetMin: '21' }, en.invalidBudget],
      [{ roundId: randomUUID() }, en.expiredHomeForm]
    ]) {
      const { html } = await request('/', { data: { ...form, ...overrides }, status: 400 });
      assert.ok(html.includes(message), message);
    }
    const [first, second] = await Promise.all([createRound(form), createRound(form)]);
    assert.equal(first, second);
    const { html, headers } = await request(first);
    assert.ok(html.includes(en.saveAdminLink));
    assert.ok(html.includes('24 December 2028'));
    assert.equal(headers.get('cache-control'), 'no-store');

    const bare = first.split('?')[0];
    await request(bare, { status: 404 });
    await request(bare + '?/add', { data: { name: 'Unauthorized' }, status: 404 });
  });

  await t.test('manages participants, budget and exclusions, then serves private tickets and gift ideas', async () => {
    const admin = await createRound();
    const action = (name, data = {}, status = 200) =>
      request(admin + '&/' + name, { data, status });
    const page = async () => (await request(admin)).html;

    assert.ok((await action('draw', {}, 400)).html.includes(en.minimumParticipants));
    await action('budget', { budgetMin: '25', budgetMax: '15' }, 400);
    await action('budget', { budgetMin: '15,50', budgetMax: '25' });
    for (const name of ['Alex', 'Bo', 'Cem']) await action('add', { name });
    await action('add', { name: '  ＡＬＥＸ  ' }, 400);
    await action('add', { name: 'x'.repeat(81) }, 400);

    const initial = await page();
    const alex = participantId(initial, 'Alex');
    const bo = participantId(initial, 'Bo');
    const cem = participantId(initial, 'Cem');
    await action('rename', { id: cem, name: 'Kim' });
    assert.equal(participantId(await page(), 'Kim'), cem);
    await action('exclude', { first: alex, second: alex }, 400);
    await action('exclude', { first: alex, second: randomUUID() }, 400);
    await action('exclude', { first: alex, second: bo });
    await action('exclude', { first: bo, second: alex });
    assert.equal((await page()).match(/aria-label="Remove exclusion for /g).length, 1);

    assert.ok((await action('draw', {}, 400)).html.includes(en.impossibleDraw));
    assert.equal(ticketLinks(await page()).length, 0);
    await action('include', { first: bo, second: alex });
    assert.doesNotMatch(await page(), /aria-label="Remove exclusion for /);
    await action('exclude', { first: alex, second: bo });
    await action('remove', { id: bo });
    assert.doesNotMatch(await page(), /aria-label="Remove exclusion for /);
    await action('add', { name: 'Bo' });
    await action('add', { name: 'Dee' });
    assert.ok((await action('add', { name: 'Fifth' }, 400)).html.includes(en.participantLimit));
    const newBo = participantId(await page(), 'Bo');
    assert.notEqual(newBo, bo);
    await action('exclude', { first: alex, second: newBo });

    await action('draw', {}, 303);
    const drawnPage = await page();
    const links = ticketLinks(drawnPage);
    const invitations = [...drawnPage.matchAll(/<textarea[^>]* readonly[^>]*>(.*?)<\/textarea>/gs)];
    assert.equal(invitations.length, links.length);
    for (const [index, [, invitation]] of invitations.entries()) {
      const link = links[index];
      assert.ok(invitation.startsWith('Hi ' + link.searchParams.get('name') + '!'));
      assert.ok(invitation.includes('Gift exchange: 24 December 2028'));
      assert.ok(invitation.includes('Budget per gift: €15.50 – €25'));
      assert.ok(invitation.replaceAll('&amp;', '&').endsWith(link.href));
    }
    assert.equal(links.length, 4);
    assert.equal(new Set(links.map((url) => url.searchParams.get('key'))).size, 4);
    await request(admin.split('?')[0] + '?/invitation', { data: { template: '{link}' }, status: 404 });
    assert.ok((await action('invitation', { template: 'Hi {name}' }, 400)).html.includes(en.invitationLinkRequired));
    assert.ok((await action('invitation', { template: '{link}' + 'x'.repeat(2000) }, 400)).html.includes(en.invitationTooLong));
    await action('invitation', { template: 'Hello {name} | {date} | {budget} | {link}' });
    const updatedPage = await page();
    for (const link of links) {
      const expected = 'Hello ' + link.searchParams.get('name') + ' | 24 December 2028 | €15.50 – €25 | ' + link.href;
      assert.ok(updatedPage.replaceAll('&amp;', '&').includes(expected));
    }
    await action('invitation', { intent: 'reset' });
    assert.ok((await page()).includes('Hi Alex!'));

    await action('draw', {}, 303);
    assert.deepEqual(ticketLinks(await page()), links);
    await action('budget', { budgetMin: '1', budgetMax: '2' }, 400);
    await action('rename', { id: alex, name: 'Changed' }, 400);
    await action('include', { first: alex, second: newBo }, 400);

    const recipients = new Map();
    for (const link of links) {
      const giver = link.searchParams.get('name');
      assert.deepEqual([...link.searchParams.keys()], ['name', 'key']);
      link.searchParams.set('name', 'Untrusted label');
      const { html, headers } = await request(link);
      assert.ok(html.includes(en.giftRecipient(giver)));
      assert.ok(!html.includes(en.giftRecipient('Untrusted label')));
      assert.equal(headers.get('cache-control'), 'no-store');
      assert.ok(html.includes('€15.50'));
      const recipient = html.match(/<h1 id="recipient">([^<]+)<\/h1>/)[1];
      assert.notEqual(giver, recipient);
      recipients.set(recipient, link);
      assert.ok(!(giver === 'Alex' && recipient === 'Bo') && !(giver === 'Bo' && recipient === 'Alex'));
      link.searchParams.set('name', giver);
    }
    assert.deepEqual([...recipients.keys()].sort(), ['Alex', 'Bo', 'Dee', 'Kim']);

    const ownLink = links.find((url) => url.searchParams.get('name') === 'Alex');
    const giverLink = recipients.get('Alex');
    const ideas = '<b>Chess set</b>';
    await request(ownLink, { data: { giftIdeas: ideas } });
    const received = await request(giverLink);
    assert.ok(received.html.includes('&lt;b>Chess set&lt;/b>'));
    assert.ok(!received.html.includes(ideas));
    const otherLink = links.find((url) => url !== ownLink && url !== giverLink);
    assert.ok(!(await request(otherLink)).html.includes('Chess set'));
    await request(ownLink, { data: { giftIdeas: 'x'.repeat(2001) }, status: 400 });
    assert.ok((await request(giverLink)).html.includes('Chess set'));
    await request(ownLink, { data: { giftIdeas: '' } });
    assert.ok((await request(giverLink)).html.includes(en.noGiftIdeas));
    await request('/ticket?name=Alex', { status: 404 });
    await request('/ticket?name=Alex', { data: { giftIdeas: ideas }, status: 404 });
  });

  await t.test('draws without exclusions and includes an open date in invitations', async () => {
    const admin = await createRound(await roundForm({ date: '' }));
    for (const name of ['Ira', 'Jo', 'Lou']) {
      await request(admin + '&/add', { data: { name } });
    }
    await request(admin + '&/draw', { data: {}, status: 303 });
    const { html } = await request(admin);
    assert.ok(html.includes('Gift exchange: To be announced'));
    const links = ticketLinks(html);
    assert.deepEqual(links.map((url) => url.searchParams.get('name')), ['Ira', 'Jo', 'Lou']);
  });

  await t.test('rejects new rounds at capacity and still accepts a retry of an existing round', async () => {
    const form = await roundForm();
    const existing = await createRound(form);
    await createRound();
    const { html } = await request('/', { data: await roundForm(), status: 503 });
    assert.ok(html.includes(en.roundLimit));
    assert.equal(await createRound(form), existing);
    await request(existing);
  });
});
