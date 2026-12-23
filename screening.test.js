import assert from 'node:assert/strict';
import test from 'node:test';
import { program, candidates } from './src/data.js';
import { assessCreator, draftInvitation, initializeRecords, outreachUpdate, repeatedCopy } from './src/screening.js';

function read(id) {
  return candidates.find((candidate) => candidate.id === id);
}

function assess(id, fields = {}) {
  return assessCreator({ ...read(id), ...fields }, candidates, program);
}

test('one current clip can justify outreach with unconfirmed background', () => {
  assert.equal(assess('c03').label, 'Contact suggested');
  assert.match(assess('c03').checks.find(({ label }) => label === 'Profile signal').description, /unconfirmed/);
  assert.equal(assess('c04').label, 'Find a stronger signal');
  assert.equal(assess('c05', { sampleNote: '' }).label, 'Contact suggested');
  assert.equal(initializeRecords(candidates, program)[0].status, 'review');
});

test('identity normalization is case-insensitive within a channel', () => {
  const assessment = assess('c02', { handle: ' @leostudyloop ' });
  assert.equal(assessment.label, 'Check duplicate');
  assert.match(assessment.next, /Leo P\./);
  assert.equal(assess('c02', { platform: 'TikTok' }).label, 'Contact suggested');
});

test('stale evidence asks for a refresh and invalid evidence fails', () => {
  assert.equal(assess('c07').label, 'Refresh evidence');
  assert.equal(assess('c01', { observedOn: '2026-11-22' }).label, 'Contact suggested');
  assert.equal(assess('c01', { observedOn: '2026-11-21' }).label, 'Refresh evidence');
  for (const observedOn of ['2026-12-23', 'invalid', '2026-11-31']) {
    assert.throws(() => assess('c01', { observedOn }), /evidence date/);
  }
});

test('invitations use the relevant clip and preserve open qualification questions', () => {
  const draft = draftInvitation(read('c05'), program);
  assert.match(draft, /Going from slides to flashcards/);
  assert.match(draft, /quick call/);
  assert.doesNotMatch(draftInvitation(read('c04'), program), /leg day/);
});

test('initial touch requires approval and hard blocks survive an approved state', () => {
  assert.equal(assess('c08').label, 'Do not contact');
  assert.equal(outreachUpdate(read('c05'), candidates, 'initial'), null);
  for (const id of ['c02', 'c08']) {
    assert.equal(outreachUpdate({ ...read(id), status: 'approved', draft: 'Hi' }, candidates, 'initial'), null);
  }
  const update = outreachUpdate({ ...read('c05'), status: 'approved', draft: 'Edited invitation' }, candidates, 'initial');
  assert.equal(update.status, 'contacted');
  assert.equal(update.detail, 'Edited invitation');
  assert.equal(outreachUpdate({ ...read('c05'), ...update }, candidates, 'initial'), null);
});

test('follow-up is available once and a reply closes it at either point', () => {
  const waiting = { ...read('c05'), status: 'contacted' };
  assert.equal(outreachUpdate(waiting, candidates, 'followup', 'Follow-up'), null);
  const due = { ...waiting, ...outreachUpdate(waiting, candidates, 'advance') };
  assert.equal(outreachUpdate(due, candidates, 'advance'), null);
  assert.equal(outreachUpdate(due, candidates, 'followup', ' '), null);
  const followed = { ...due, ...outreachUpdate(due, candidates, 'followup', 'Follow-up') };
  assert.equal(followed.status, 'followed');
  assert.equal(outreachUpdate(followed, candidates, 'followup', 'Again'), null);
  for (const record of [due, followed]) {
    const replied = { ...record, ...outreachUpdate(record, candidates, 'reply') };
    assert.equal(replied.status, 'replied');
    assert.equal(outreachUpdate(replied, candidates, 'followup', 'Again'), null);
    assert.equal(outreachUpdate(replied, candidates, 'advance'), null);
  }
});

test('matching copy is refused after normalizing case and whitespace', () => {
  const approved = { ...read('c05'), status: 'approved', draft: 'A shared invitation' };
  const pool = [...candidates.filter(({ id }) => id !== 'c01'), { ...read('c01'), draft: 'a Shared  invitation\n' }];
  assert.equal(repeatedCopy(approved, pool, approved.draft), 'Maya Chen');
  assert.equal(outreachUpdate(approved, pool, 'initial'), null);
  assert.equal(outreachUpdate({ ...approved, status: 'contacted', followUpDue: true }, pool, 'followup', approved.draft), null);
});
