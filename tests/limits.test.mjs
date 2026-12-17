import assert from 'node:assert/strict';
import { test } from 'node:test';
import { messages } from '../src/lib/i18n.ts';
import { participantId, testApp } from './app.mjs';

test('zero disables both count limits', async (t) => {
  const { request, createRound } = await testApp(t, {
    env: { MATANA_ROUND_LIMIT: '0', MATANA_PARTICIPANT_LIMIT: '0' }
  });
  const admin = await createRound();

  // Fill the temporary database through the application API past the default limits.
  for (let index = 1; index <= 100; index += 1) {
    await request(admin + '&/add', { data: { name: 'Participant ' + index } });
  }
  await request(admin + '&/add', { data: { name: 'Participant 101' } });
  assert.ok(participantId((await request(admin)).html, 'Participant 101'));

  for (let index = 1; index <= 1000; index += 1) {
    await createRound();
  }
  assert.ok((await request(admin)).html.includes(messages.en.saveAdminLink));
});
