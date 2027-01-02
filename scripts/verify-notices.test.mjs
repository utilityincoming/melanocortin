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

const abstract = { key: 'abstract', doi: '10.1/ABC' };
const work = { DOI: '10.1/abc', title: ['A study'] };
const viaCrossref = (answer, baseline = [], library = [abstract]) => screen(library, baseline, async () => [], async () => answer);

test('a DOI record missing from Europe PMC is screened through Crossref', async () => {
  const clean = await viaCrossref(work);
  assert.equal(report(clean, 2).code, 0);
  assert.equal(clean.viaCrossref, 1);
  assert.match(report(clean, 2).summary, /Screened 1 of 1 .*1 others have no identifier/);
});

test('Crossref notices require review until they are in the baseline', async () => {
  const retracted = { ...work, 'updated-by': [{ type: 'retraction', DOI: '10.1/R' }] };
  assert.equal(report(await viaCrossref(retracted), 1).code, 10);
  assert.equal(report(await viaCrossref({ ...work, title: ['RETRACTED: A study'] }), 1).code, 10);
  const reviewed = [{ key: 'abstract', doi: '10.1/r', citation: 'Notice' }];
  assert.equal(report(await viaCrossref(retracted, reviewed), 1).code, 0);
  assert.equal(report(await viaCrossref(work, reviewed), 1).code, 10);
});

test('a failed or wrong Crossref answer is a technical failure, not a pass', async () => {
  for (const answer of [undefined, { ...work, DOI: '10.1/other' }, { ...work, 'updated-by': [{}] }]) {
    const result = await viaCrossref(answer);
    assert.equal(report(result, 1).code, 20);
    assert.equal(result.screened, 0);
  }
  const down = await screen([abstract], [], async () => [], async () => { throw Error('timeout'); });
  assert.equal(report(down, 1).code, 20);
});

test('a record with a PMID never falls back', async () => {
  const result = await viaCrossref(work, [], [{ ...abstract, pmid: '123' }]);
  assert.equal(report(result, 1).code, 20);
});
