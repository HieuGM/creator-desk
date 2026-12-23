import assert from 'node:assert/strict';
import test from 'node:test';
import { program, candidates } from './src/data.js';
import { assessCreator, draftInvitation, initializeRecords, outreachUpdate, repeatedCopy } from './src/screening.js';
import { applyIntake, exportQueue, parseIntake } from './src/intake.js';
import { composeOutreach, outreachEvidence } from './src/drafting.js';
import { replyPlan } from './src/replies.js';
import { quickCallFile } from './src/calendar.js';

function read(id) {
  return candidates.find((candidate) => candidate.id === id);
}

function assess(id, fields = {}) {
  return assessCreator({ ...read(id), ...fields }, candidates, program);
}

test('one current clip can justify outreach with unconfirmed background', () => {
  const nina = read('c03');
  const fit = { label: 'Campus life', aligned: true };
  assert.equal(assess('c03').label, 'Find a stronger signal');
  const model = assessCreator(nina, candidates, program, fit);
  assert.equal(model.label, 'Contact suggested');
  assert.equal(model.modelChangedAction, true);
  assert.match(model.checks.find(({ label }) => label === 'Profile signal').description, /unconfirmed/);
  assert.equal(assessCreator({ ...nina, format: 'montage' }, candidates, program, fit).label, 'Find a stronger signal');
  assert.equal(assessCreator({ ...nina, optedOut: true }, candidates, program, fit).label, 'Do not contact');
  assert.equal(assess('c04').label, 'Verify clip evidence');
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

test('CSV import previews quoted notes, skips collisions and applies consent to known accounts', () => {
  const existing = initializeRecords(candidates, program);
  const csv = [
    'name,platform,handle,sample_note,observed_on,source_url,opted_out',
    'Alex,TikTok,@alex.work,"Video with cards, notes and a quiz",2026-12-22,https://example.org/clip,no',
    'Alex alias,tiktok,@ALEX.WORK,,wrong-format,,yes',
    'Existing,TikTok,@MAYA.STUDYDESK,,bad-date,,yes',
    'Unknown,SoundCloud,@wrong,,,,no',
    'Danger,TikTok,@danger,,,javascript:alert(1),no',
  ].join('\n');
  const preview = parseIntake(csv, existing, () => 'import-1');
  assert.equal(preview.records.length, 1);
  assert.equal(preview.records[0].sampleNote, 'Video with cards, notes and a quiz');
  assert.deepEqual(preview.duplicates, [3, 4]);
  assert.equal(preview.rejected.length, 2);
  const applied = applyIntake(existing, preview);
  assert.ok(applied.find(({ id }) => id === 'import-1').optedOut);
  assert.equal(assessCreator(applied[0], applied, program).label, 'Do not contact');
  assert.throws(() => parseIntake('a,b\n1,2', candidates), /Missing required columns/);
  const exported = exportQueue([{ ...preview.records[0], name: '=SUM(1+2)' }]);
  assert.match(exported, /'=SUM/);
});

test('manual outreach never advances time and opt-out closes the handoff', () => {
  const now = Date.UTC(2026, 11, 22);
  const candidate = { ...read('c05'), origin: 'import', status: 'approved', draft: 'Hi Jules.' };
  const sent = { ...candidate, ...outreachUpdate(candidate, candidates, 'initial', '', now) };
  assert.equal(sent.title, 'Initial outreach logged');
  assert.equal(outreachUpdate(sent, candidates, 'advance', '', now), null);
  assert.equal(outreachUpdate(sent, candidates, 'followup', 'A follow-up.', now + 60_000), null);
  assert.equal(outreachUpdate(sent, candidates, 'followup', 'A follow-up.', now + 86_400_000).status, 'followed');
  const optOut = { ...sent, ...outreachUpdate(sent, candidates, 'optout') };
  assert.equal(optOut.optedOut, true);
  assert.equal(outreachUpdate(optOut, candidates, 'reply'), null);
});

test('originality concerns and contradictory evidence override optimistic tags', () => {
  const repost = { ...read('c05'), sampleNote: 'This account reposts another creator. No original demo.' };
  assert.equal(assessCreator(repost, candidates, program, { label: 'Practice and recall', aligned: true }).label, 'Verify clip evidence');
  assert.equal(assessCreator(read('c05'), candidates, program, { label: 'Fitness content', aligned: false }).label, 'Verify clip evidence');
  assert.equal(assessCreator({ ...read('c05'), profileNote: '' }, candidates, program, null).label, 'Verify clip evidence');
  assert.equal(assessCreator(read('c05'), candidates, program, null).label, 'Contact suggested');
});

test('outreach needs an exact source observation and a matching pitch angle', () => {
  const record = { ...read('c05'), sampleNote: 'See https://example.org. Voiceover shows flashcards for practice.' };
  const notes = outreachEvidence(record);
  assert.deepEqual(notes, ['Voiceover shows flashcards for practice.']);
  assert.equal(composeOutreach(record, notes, { index: 3, label: 'Practice and recall' }), null);
  const draft = composeOutreach(record, notes, { index: 0, label: 'Practice and recall' });
  assert.equal(draft.evidence, notes[0]);
  assert.match(draft.copy, /self-test viewers could try/);
  assert.match(draft.copy, /15-minute call/);
  assert.doesNotMatch(draft.copy, /example.org/);
});

test('reply review pauses follow-up and preserves reviewer control', () => {
  const record = { ...read('c05'), status: 'reply_review', followUpDue: true };
  assert.equal(outreachUpdate(record, candidates, 'followup', 'Another touch'), null);
  assert.equal(outreachUpdate(record, candidates, 'reply').status, 'replied');
  assert.equal(outreachUpdate(record, candidates, 'optout').optedOut, true);
  assert.equal(replyPlan('Please stop messaging me.', 'interested').intent, 'optout');
  assert.equal(replyPlan('Thanks for the note.', 'optout').intent, 'review');
  assert.equal(replyPlan('I will think about it.').intent, 'review');
});

test('calendar export has the correct duration and escapes titles', () => {
  const file = quickCallFile({ id: 'a', name: 'Jules, Rivera' }, '2026-12-22T12:00:00Z', 0);
  assert.match(file, /DTSTART:20261222T120000Z/);
  assert.match(file, /DTEND:20261222T121500Z/);
  assert.match(file, /Jules\\, Rivera/);
});
