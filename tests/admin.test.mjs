import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { participantId, testApp, ticketLinks } from './app.mjs';

test('admin CLI lists, inspects, restores access and permanently deletes one round', async (t) => {
  const { request, roundForm, createRound, databasePath } = await testApp(t);
  const admin = await createRound(await roundForm({ name: 'Round to remove' }));
  const other = await createRound(await roundForm({ name: 'Round to keep' }));
  const id = admin.split('?')[0].split('/').at(-1);
  const action = (name, data = {}, status = 200) =>
    request(admin + '&/' + name, { data, status });
  for (const name of ['Alex', 'Bo', 'Cem', 'Dee']) await action('add', { name });
  const { html } = await request(admin);
  await action('exclude', { first: participantId(html, 'Alex'), second: participantId(html, 'Bo') });
  await action('draw', {}, 303);
  const [ticket] = ticketLinks((await request(admin)).html);
  await request(ticket, { data: { giftIdeas: 'Chess set' } });

  function cli(args, status = 0, { path = databasePath, origin = 'https://matana.test' } = {}) {
    const result = spawnSync('./scripts/admin.mjs', ['sessions', ...args], {
      env: { ...process.env, DATABASE_PATH: path, ORIGIN: origin },
      encoding: 'utf8'
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr);
    return status === 0 ? JSON.parse(result.stdout) : result.stderr;
  }

  assert.match(cli(['list'], 1, { path: databasePath + '.missing' }), /Database file not found/);
  const list = cli(['list']);
  assert.deepEqual(list.map(({ name }) => name), ['Round to keep', 'Round to remove']);
  const details = cli(['show', id]);
  assert.equal(details.participantCount, 4);
  assert.equal(details.budgetMaxCents, 2000);
  assert.equal(details.eventDate, '2028-12-24');
  assert.equal(typeof details.drawnAt, 'number');
  assert.deepEqual(details.participants, ['Alex', 'Bo', 'Cem', 'Dee']);
  const [exclusion] = details.exclusions;
  assert.equal(details.exclusions.length, 1);
  assert.deepEqual([exclusion.firstName, exclusion.secondName].sort(), ['Alex', 'Bo']);
  assert.deepEqual(Object.keys(details).sort(), [
    'budgetMaxCents', 'budgetMinCents', 'drawnAt', 'eventDate', 'exclusions',
    'id', 'name', 'participantCount', 'participants'
  ]);

  assert.match(cli(['restore-admin', id], 1), /--yes/);
  assert.match(cli(['restore-admin', id, '--yes'], 1, { origin: 'https://matana.test/path' }), /Set ORIGIN/);
  await request(admin);
  const { adminUrl } = cli(['restore-admin', id, '--yes']);
  assert.ok(adminUrl.startsWith('https://matana.test/round/' + id + '?key='));
  await request(admin, { status: 404 });
  assert.deepEqual(ticketLinks((await request(adminUrl)).html)[0], ticket);
  assert.ok((await request(ticket)).html.includes('Chess set'));

  assert.match(cli(['delete', id], 1), /--yes/);
  assert.equal(cli(['show', id]).id, id);
  assert.deepEqual(cli(['delete', id, '--yes']), { deleted: id });
  assert.match(cli(['show', id], 1), /Round not found/);
  assert.match(cli(['delete', id, '--yes'], 1), /Round not found/);
  await request(admin, { status: 404 });
  await request(adminUrl, { status: 404 });
  await request(ticket, { status: 404 });
  await request(other);
  assert.deepEqual(cli(['list']).map(({ name }) => name), ['Round to keep']);

  using db = new DatabaseSync(databasePath, { readOnly: true });
  for (const table of ['participants', 'assignments', 'excluded_pairs']) {
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM ' + table).get().count, 0);
  }
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
});
