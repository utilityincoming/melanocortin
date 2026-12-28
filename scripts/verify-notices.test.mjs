import test from 'node:test';
import assert from 'node:assert/strict';
import { screen, report } from './verify-notices.mjs';

const paper = { key: 'sample', pmid: '123' };
const correction = { key: paper.key, pmid: '456', citation: 'Journal 2025' };
const hit = { source: 'MED', id: paper.pmid };
const notice = { type: 'Erratum in', id: '456', reference: 'Journal 2025.' };
const withLink = link => ({ ...hit, commentCorrectionList: { commentCorrection: [link] } });

test('reviewed correction passes', async () => {
  const result = await screen([paper], [correction], async () => [withLink(notice)]);
  assert.equal(report(result, 1).code, 0);
  assert.equal(result.screened, 1);
});

test('new notices and missing reviewed links on matched records require review', async () => {
  for (const type of ['Erratum in', 'Retraction in', 'Expression of concern in']) {
    const result = await screen([paper], [], async () => [withLink({ ...notice, type })]);
    assert.equal(report(result, 1).code, 10);
    assert.ok(result.scientific[0].includes(type));
  }
  const missing = await screen([paper], [correction], async () => [hit]);
  assert.equal(report(missing, 1).code, 10);
});

test('outage or failed match cannot imply a missing correction', async () => {
  for (const lookup of [async () => { throw Error('timeout'); }, async () => [], async () => [hit, hit]]) {
    const result = await screen([paper], [correction], lookup);
    assert.equal(report(result, 1).code, 20);
    assert.equal(result.screened, 0);
    assert.deepEqual(result.scientific, []);
  }
});

test('a later outage preserves earlier scientific alerts', async () => {
  const records = Array.from({ length: 21 }, (_, i) => ({ key: 'paper-' + i, pmid: String(i) }));
  const result = await screen(records, [], async batch => {
    if (batch.length === 1) throw Error('timeout');
    return batch.map(r => ({ source: 'MED', id: r.pmid,
      pubTypeList: { pubType: r.pmid === '0' ? ['Retracted Publication'] : [] } }));
  });
  assert.equal(result.screened, 20);
  const { summary, code } = report(result, records.length);
  assert.equal(code, 30);
  assert.match(summary, /Scientific alert/);
  assert.match(summary, /Technical failure/);
});
