import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { inputValue, testApp, ticketLinks } from './app.mjs';

test('migrates a legacy round while preserving existing ticket links and gift ideas', async (t) => {
  const sessionKey = randomBytes(32).toString('base64url');
  const ticketKey = randomBytes(32).toString('base64url');
  const { request } = await testApp(t, {
    async seed(db) {
      for (const migration of ['001_initial.sql', '002_gift_ideas.sql']) {
        db.exec(await readFile(new URL('../src/lib/server/migrations/' + migration, import.meta.url), 'utf8'));
      }
      db.exec('PRAGMA user_version = 2');
      db.prepare('INSERT INTO browser_sessions VALUES (?, ?, ?)')
        .run('session', createHash('sha256').update(sessionKey).digest('hex'), Date.now() + 60_000);
      db.exec(`
        INSERT INTO groups VALUES ('legacy', 'session', 'Legacy round', 1000, 2000, NULL, 1);
        INSERT INTO participants VALUES ('alex', 'legacy', 'Alex', 'alex', ''),
                                        ('bo', 'legacy', 'Bo', 'bo', 'Board game');
      `);
      db.prepare('INSERT INTO assignments VALUES (?, ?, ?, ?)').run('legacy', 'alex', 'bo', ticketKey);
    }
  });

  const round = '/round/legacy';
  const claim = round + '/claim';
  const headers = { cookie: 'matana_session=' + sessionKey };
  await request(round, { status: 404 });
  await request(claim, { status: 404 });
  assert.equal((await request(round, { headers, status: 303 })).headers.get('location'), claim);
  const { html } = await request(claim, { headers });
  const data = { requestNonce: inputValue(html, 'requestNonce') };
  const claimed = await request(claim, { data, headers, status: 303 });
  const admin = claimed.headers.get('location');

  const links = ticketLinks((await request(admin)).html);
  assert.equal(links.length, 1);
  assert.ok(links[0].searchParams.get('key') === ticketKey);
  const ticket = await request('/ticket?key=' + ticketKey);
  assert.ok(ticket.html.includes('Board game'));
  await request(claim, { headers, status: 404 });
});
