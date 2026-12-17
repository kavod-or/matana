import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { messages } from '../src/lib/i18n.ts';

const origin = 'https://matana.test';

export async function testApp(t, { env, seed } = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'matana-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'test.sqlite');
  if (seed) {
    using fixture = new DatabaseSync(path);
    await seed(fixture);
  }

  // Use the built SvelteKit server with Fetch requests so the suite needs no listening port.
  const { server } = await import('../build/server/server.js');
  await server.init({
    env: { DATABASE_PATH: path, MATANA_SOURCE_URL: 'https://source.example/matana', ...env }
  });

  async function request(path, { data, headers, status = 200 } = {}) {
    const url = new URL(path, origin);
    assert.equal(url.origin, origin);
    const response = await server.respond(new Request(url, {
      method: data ? 'POST' : 'GET',
      headers: { accept: 'text/html', 'accept-language': 'en', origin, ...headers },
      body: data ? new URLSearchParams(data) : undefined
    }), { getClientAddress: () => '127.0.0.1' });
    const html = await response.text();
    assert.equal(response.status, status);
    return { html, headers: response.headers };
  }

  async function roundForm(overrides = {}) {
    const { html } = await request('/');
    return {
      roundId: inputValue(html, 'roundId'),
      requestNonce: inputValue(html, 'requestNonce'),
      signature: inputValue(html, 'signature'),
      name: 'Test round',
      budgetMin: '10',
      budgetMax: '20',
      date: '2028-12-24',
      ...overrides
    };
  }

  async function createRound(data) {
    const response = await request('/', { data: data ?? await roundForm(), status: 303 });
    const location = response.headers.get('location');
    assert.match(location, /^\/round\/[\w-]+\?key=[\w-]{43}$/);
    return location;
  }

  return { request, roundForm, createRound, databasePath: path };
}

export function inputValue(html, name) {
  const input = html.match(new RegExp('<input[^>]* name="' + name + '"[^>]* value="([^"]*)"'));
  assert.ok(input, 'Expected form field ' + name);
  return input[1];
}

export function participantId(html, name) {
  const row = html.matchAll(/<form class="participant-row"[^>]*>.*?<\/form>/gs);
  for (const [form] of row) {
    if (form.includes('aria-label="' + messages.en.nameOf(name) + '"')) return inputValue(form, 'id');
  }
  assert.fail('Expected participant row for ' + name);
}

export function ticketLinks(html) {
  return [...html.matchAll(/<input[^>]* value="([^"]*\/ticket\?name=[^"]+)"[^>]*>/g)]
    .map(([, link]) => new URL(link.replaceAll('&amp;', '&')));
}
