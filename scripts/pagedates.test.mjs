import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commitDay } from '../src/lib/pagedates.mjs';

const at = (iso) => commitDay(Date.parse(iso) / 1000);

test('a commit gets the same day whatever offset it was made in', () => {
  // #371: written in a UTC container, squash-merged in US Central.
  assert.equal(at('2027-01-01T00:03:00+00:00'), '2026-12-31');
  assert.equal(at('2026-12-31T18:07:39-06:00'), '2026-12-31');
});

test('follows daylight saving', () => {
  assert.equal(at('2026-07-01T04:59:00Z'), '2026-06-30');
  assert.equal(at('2026-07-01T05:00:00Z'), '2026-07-01');
});
