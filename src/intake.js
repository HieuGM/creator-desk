import Papa from 'papaparse';
import { accountKey } from './screening.js';

export const fileLimit = 512 * 1024;
export const workspaceLimit = 120;
export const supportedChannels = ['TikTok', 'Instagram', 'Facebook', 'YouTube'];
const requiredColumns = ['name', 'platform', 'handle'];
const intakeColumns = [
  ...requiredColumns, 'sample_title', 'sample_note', 'profile_note', 'observed_on',
  'source_url', 'background', 'topic', 'format', 'opted_out',
];
const acceptedYes = new Set(['1', 'true', 'yes']);
const acceptedNo = new Set(['0', 'false', 'no', '']);

export function validEvidenceDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

export function sourceLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function parseIntake(csv, existing, makeId = () => globalThis.crypto.randomUUID()) {
  if (new TextEncoder().encode(csv).length > fileLimit) throw new Error('Choose a CSV smaller than 512 KB.');
  const parsed = Papa.parse(csv, { header: true, skipEmptyLines: 'greedy', transformHeader: (header) => header.trim().toLowerCase() });
  if (parsed.errors.length || Object.keys(parsed.meta.renamedHeaders ?? {}).length) {
    throw new Error('The CSV has an inconsistent row or repeated column. Compare it with the template.');
  }
  const absent = requiredColumns.filter((column) => !parsed.meta.fields?.includes(column));
  if (absent.length) throw new Error(`Missing required columns: ${absent.join(', ')}.`);

  const byKey = new Map();
  for (const record of existing) {
    const key = accountKey(record);
    const sameAccount = byKey.get(key) ?? [];
    sameAccount.push(record);
    byKey.set(key, sameAccount);
  }
  const records = [];
  const duplicates = [];
  const rejected = [];
  const suppress = new Set();

  for (const [index, row] of parsed.data.entries()) {
    const field = (key, max = 600) => String(row[key] ?? '').trim().slice(0, max);
    const rowNumber = index + 2;
    const name = field('name', 80);
    const platform = supportedChannels.find((channel) => channel.toLowerCase() === field('platform').toLowerCase());
    const handle = field('handle').replace(/^'(?=@)/, '').replace(/^@+/, '');
    const observedOn = field('observed_on');
    const source = field('source_url', 2048);
    const optOut = field('opted_out').toLowerCase();
    const optedOut = acceptedYes.has(optOut);
    if (!name || !platform || !/^[\p{L}\p{N}._-]{1,60}$/u.test(handle)) {
      rejected.push({ row: rowNumber, reason: 'Add a name, a supported platform and a handle.' });
      continue;
    }
    if (!optedOut && !acceptedNo.has(optOut)) {
      rejected.push({ row: rowNumber, reason: 'Use yes or no for opted_out.' });
      continue;
    }
    const account = { platform, handle: `@${handle}` };
    const key = accountKey(account);
    const known = byKey.get(key);
    if (known) {
      duplicates.push(rowNumber);
      if (optedOut) for (const record of known) suppress.add(record.id);
      continue;
    }
    if (observedOn && !validEvidenceDate(observedOn)) {
      rejected.push({ row: rowNumber, reason: 'Use YYYY-MM-DD for the observation date.' });
      continue;
    }
    if (source && !sourceLink(source)) {
      rejected.push({ row: rowNumber, reason: 'Use an HTTPS source URL.' });
      continue;
    }
    if (existing.length + records.length >= workspaceLimit) {
      rejected.push({ row: rowNumber, reason: `The workspace can hold ${workspaceLimit} profiles.` });
      continue;
    }
    const record = {
      id: makeId(), ...account, name, color: 'mint', origin: 'import', status: 'queued',
      sampleTitle: field('sample_title', 150), sampleNote: field('sample_note', 500),
      profileNote: field('profile_note', 500), observedOn,
      sourceUrl: sourceLink(source), background: field('background', 80),
      topic: field('topic', 80).toLowerCase(), format: field('format', 80).toLowerCase(),
      optedOut, assessment: null, history: [{ title: 'Imported from CSV', detail: `Data row ${rowNumber - 1}` }],
    };
    records.push(record);
    byKey.set(key, [record]);
  }
  return { records, duplicates, rejected, suppress: [...suppress] };
}

export function applyIntake(previous, result) {
  return [...previous, ...result.records].map((record) => {
    if (!result.suppress.includes(record.id) || record.optedOut) return record;
    const reopen = ['queued', 'failed', 'review', 'approved'].includes(record.status);
    return {
      ...record,
      ...(reopen ? { status: 'queued', assessment: null, draft: undefined, decisionNote: undefined } : {}),
      optedOut: true,
      followUpDue: false,
      history: [...record.history, { title: 'Opt-out imported', detail: 'Outreach paused for this account.' }],
    };
  });
}

export function intakeTemplate() {
  return Papa.unparse({
    fields: intakeColumns,
    data: [
      ['Alex Demo', 'TikTok', '@alex.workspace', 'Revision setup', 'Film of a student turning class notes into flashcards.',
        '', new Date().toISOString().slice(0, 10), '', '', '', '', 'no'],
    ],
  });
}

export function exportQueue(records) {
  return Papa.unparse(records.map((record) => ({
    name: record.name,
    platform: record.platform,
    handle: record.handle,
    source_url: record.sourceUrl ?? '',
    observed_on: record.observedOn,
    sample_title: record.sampleTitle,
    sample_note: record.sampleNote,
    profile_note: record.profileNote,
    background: record.background,
    topic: record.topic,
    format: record.format,
    opted_out: record.optedOut ? 'yes' : 'no',
    status: record.status,
    recommendation: record.assessment?.label ?? '',
    evidence_match: record.assessment?.semantic?.label ?? '',
    approved_invitation: record.draft ?? '',
    creator_reply: record.replyText ?? '',
    reply_intent: record.replyAnalysis?.intent ?? '',
    suggested_reply_action: record.replyAnalysis?.title ?? '',
    reviewer_note: record.decisionNote ?? '',
  })), { escapeFormulae: true });
}
