import assert from 'node:assert/strict';
import test from 'node:test';
import { campaign, candidates } from './src/data.js';
import { assessCreator, initializeRecords } from './src/screening.js';

function assess(id, fields = {}, records = candidates) {
  const creator = candidates.find((record) => record.id === id);
  return assessCreator({ ...creator, ...fields }, records, campaign);
}

test('an appropriate creator is proposed but still waits for the reviewer', () => {
  assert.equal(assess('c01').label, 'Shortlist suggested');
  const [first, ...others] = initializeRecords(candidates, campaign);
  assert.equal(first.status, 'review');
  assert.ok(others.every((record) => record.status === 'queued'));
});

test('a same-channel handle collision ignores case and surrounding whitespace', () => {
  const assessment = assess('c02', { handle: ' @leostudyloop ' });
  assert.equal(assessment.label, 'Check duplicate');
  assert.match(assessment.next, /Leo P\./);
  assert.equal(assess('c02', { platform: 'TikTok' }).label, 'Shortlist suggested');
});

test('missing and old source evidence route to questions', () => {
  assert.equal(assess('c03').label, 'Needs evidence');
  assert.equal(assess('c07').label, 'Needs evidence');
  assert.equal(assess('c01', { observedOn: '2026-11-22' }).label, 'Shortlist suggested');
  assert.equal(assess('c01', { observedOn: '2026-11-21' }).label, 'Needs evidence');
});

test('strong reach cannot outweigh mismatched content or a risky claim', () => {
  assert.equal(assess('c04').label, 'Consider passing');
  assert.equal(assess('c08').label, 'Verify the claim');
  assert.equal(assess('c05', { views: null }).label, 'Shortlist suggested');
});

test('a corrected record can be reassessed without mutating the sample', () => {
  assert.equal(assess('c03', { markets: ['US'], audienceNote: 'December media kit lists US students.' }).label, 'Shortlist suggested');
  assert.equal(assess('c03').label, 'Needs evidence');
});

test('invalid evidence date or view count fails explicitly', () => {
  assert.throws(() => assess('c01', { observedOn: '2026-12-23' }), /evidence date/);
  assert.throws(() => assess('c01', { observedOn: 'invalid' }), /evidence date/);
  assert.throws(() => assess('c01', { views: -10 }), /average views/);
});
