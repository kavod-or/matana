import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateLabel } from '../src/lib/format.ts';

test('formats a calendar date with the browser region and keeps the selected day', () => {
  const previousZone = process.env.TZ;
  try {
    for (const zone of ['America/Los_Angeles', 'Pacific/Kiritimati']) {
      process.env.TZ = zone;
      assert.equal(dateLabel('2028-12-24', 'en', ['en-US']), 'December 24, 2028');
      assert.equal(dateLabel('2028-12-24', 'en', ['en-GB']), '24 December 2028');
      assert.equal(dateLabel('2028-12-24', 'de'), '24. Dezember 2028');
    }
  } finally {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
});
