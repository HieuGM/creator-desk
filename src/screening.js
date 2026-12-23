import { evidenceConcern } from './signals.js';

const cleanHandle = (handle) => handle.trim().replace(/^@+/, '').toLowerCase();
const cleanCopy = (copy) => copy.trim().toLowerCase().replace(/\s+/g, ' ');
const day = 86_400_000;
const check = (label, tone, description) => ({ label, tone, description });

export const accountKey = (record) => `${record.platform.toLowerCase()}:${cleanHandle(record.handle)}`;
export const evidenceReferenceDate = (record, brief) => record.origin === 'import'
  ? new Date().toISOString().slice(0, 10)
  : brief.asOf;

export function contactBlock(record, records) {
  const accounts = records.filter((candidate) => accountKey(candidate) === accountKey(record));
  if (record.optedOut || accounts.some((candidate) => candidate.optedOut)) {
    return { label: 'Do not contact', reason: 'The contact history records an opt-out for this account.' };
  }
  const duplicate = accounts.find((candidate) => candidate.id !== record.id);
  if (duplicate) return { label: 'Check duplicate', reason: `The same ${record.platform} handle is listed for ${duplicate.name}.` };
  return null;
}

export function assessCreator(record, records, brief, semantic) {
  const observed = Date.parse(record.observedOn);
  const age = record.observedOn ? Math.floor((Date.parse(evidenceReferenceDate(record, brief)) - observed) / day) : null;
  if (age !== null && (!Number.isFinite(age) || age < 0 || new Date(observed).toISOString().slice(0, 10) !== record.observedOn)) {
    throw new Error('Check the evidence date, then run the checks again.');
  }

  const block = contactBlock(record, records);
  const hasClip = Boolean(record.sampleNote.trim());
  const taggedClip = hasClip && brief.topics.includes(record.topic) && brief.formats.includes(record.format);
  const concern = hasClip ? evidenceConcern(record.sampleNote) : '';
  const mismatch = taggedClip && semantic?.aligned === false;
  const needsCorroboration = taggedClip && semantic === null;
  const clipFit = taggedClip && !concern && !mismatch && !needsCorroboration;
  const allowsModel = (!record.topic || brief.topics.includes(record.topic)) && (!record.format || brief.formats.includes(record.format));
  const modelFit = hasClip && allowsModel && !concern && semantic?.aligned === true;
  const hasBackground = Boolean(record.background && record.profileNote.trim());
  const backgroundFit = hasBackground && brief.backgrounds.includes(record.background);
  const recent = age !== null && age <= 30;
  const checks = [
    hasClip
      ? check('Video sample', clipFit || modelFit ? 'good' : 'caution', [record.sampleTitle && `“${record.sampleTitle}”`, record.sampleNote].filter(Boolean).join(' · '))
      : check('Video sample', 'caution', 'No clip observation recorded. One current profile signal can still justify contact.'),
    hasBackground
      ? check('Profile signal', backgroundFit ? 'good' : 'caution', `${record.background} · ${record.profileNote}`)
      : check('Profile signal', 'caution', 'Background is unconfirmed. Check it on the call if the clip supports contact.'),
    check('Evidence date', recent ? 'good' : 'caution', recent
      ? (age === 0 ? 'Observed today in this scenario.' : `Observed ${age} days before review.`)
      : (age === null ? 'Capture date missing. Verify that the evidence is current.' : `Observed ${age} days before review. Refresh the evidence.`)),
    block
      ? check('Contact history', 'concern', block.reason)
      : check('Contact history', 'good', 'No exact handle collision on this channel or opt-out in this workspace.'),
  ];
  if (block) return { label: block.label, tone: 'concern', next: block.reason, checks, priority: 1 };
  if (!recent) return { label: 'Refresh evidence', tone: 'caution', next: 'Find a current clip or profile signal before approving an invitation.', checks, priority: 2, semantic };
  if (concern || mismatch) {
    const next = concern || `The scout tags and clip note disagree. The closest comparison was ${semantic.label.toLowerCase()}. Verify the clip before approving outreach.`;
    return { label: 'Verify clip evidence', tone: 'caution', priority: 3, checks, semantic, next };
  }
  if (needsCorroboration && !backgroundFit) {
    return { label: 'Verify clip evidence', tone: 'caution', priority: 3, checks, semantic,
      next: 'The scout tags fit the brief. Check the clip itself for a relevant walkthrough before approving.' };
  }
  if (clipFit || modelFit || backgroundFit) {
    const modelChangedAction = modelFit && !clipFit && !backgroundFit;
    return {
      label: 'Contact suggested', tone: 'good', priority: 4, checks, semantic, modelChangedAction,
      next: modelChangedAction
        ? 'The model found a relevant example in the untagged clip note. Verify the observation and review an invitation.'
        : 'Review the invitation. Confirm goals, availability and fit in a quick call after a reply.',
    };
  }
  return {
    label: 'Find a stronger signal', tone: 'caution', priority: 3, checks, semantic,
    next: 'Look for a relevant sample or documented profile experience before inviting this creator.',
  };
}

export function draftInvitation(record, brief) {
  const first = record.name.split(' ')[0];
  const taggedClip = brief.topics.includes(record.topic) && brief.formats.includes(record.format);
  const reason = record.sampleTitle && record.sampleNote && (taggedClip || record.assessment?.modelChangedAction)
    ? `I saw your clip “${record.sampleTitle}” while looking for creators who explain student workflows.`
    : 'I came across your profile while looking for creators for a student campaign.';
  return `Hi ${first}! ${reason} We’re looking for short videos that show a useful study habit or tool. Would you be open to a quick call about the project and the trial?`;
}

export function draftFollowUp(record) {
  return `Hi ${record.name.split(' ')[0]}! Checking in about the short-form creator project. If you’re interested, we’d be happy to share the details on a quick call. No worries if the timing isn’t right.`;
}

export function repeatedCopy(record, records, copy) {
  const normalized = cleanCopy(copy);
  if (!normalized) return null;
  const match = records.find((candidate) => candidate.id !== record.id && [
    candidate.draft, candidate.followUpCopy,
  ].some((prior) => prior && cleanCopy(prior) === normalized));
  return match?.name ?? null;
}

export function followUpAvailable(record, now = Date.now()) {
  if (record.status !== 'contacted') return false;
  return record.origin === 'import'
    ? Number.isFinite(Date.parse(record.firstTouchAt)) && now - Date.parse(record.firstTouchAt) >= day
    : Boolean(record.followUpDue);
}

export function outreachUpdate(record, records, action, copy = '', now = Date.now()) {
  const block = contactBlock(record, records);
  const message = copy.trim();
  const manual = record.origin === 'import';
  switch (action) {
    case 'initial':
      if (block || record.status !== 'approved' || !record.draft?.trim() || repeatedCopy(record, records, record.draft)) return null;
      return {
        status: 'contacted', followUpDue: false, firstTouchAt: new Date(now).toISOString(),
        title: manual ? 'Initial outreach logged' : 'Initial outreach simulated', detail: record.draft,
      };
    case 'advance':
      if (manual || block || record.status !== 'contacted' || record.followUpDue) return null;
      return { followUpDue: true, title: 'Simulated 24 hours elapsed', detail: 'No reply in the sample scenario. One follow-up is available.' };
    case 'followup':
      if (block || !followUpAvailable(record, now) || !message
        || repeatedCopy(record, records, message) || (record.draft && cleanCopy(record.draft) === cleanCopy(message))) return null;
      return {
        status: 'followed', followUpDue: false, followUpCopy: message,
        title: manual ? 'Follow-up logged' : 'Follow-up simulated', detail: message,
      };
    case 'reply':
      if (block || !['contacted', 'followed', 'reply_review'].includes(record.status)) return null;
      return {
        status: 'replied', followUpDue: false,
        title: manual ? 'Interested reply logged' : 'Sample reply logged', detail: 'Growth can arrange a quick call.',
      };
    case 'decline':
      if (!['contacted', 'followed', 'reply_review'].includes(record.status)) return null;
      return { status: 'pass', followUpDue: false, title: 'Declined reply logged', detail: 'This outreach sequence is closed.' };
    case 'optout':
      if (record.optedOut || !['approved', 'contacted', 'followed', 'reply_review', 'replied'].includes(record.status)) return null;
      return { status: 'pass', optedOut: true, followUpDue: false, title: 'Opt-out recorded', detail: 'Future outreach for this account is blocked.' };
    default:
      return null;
  }
}

export function initializeRecords(candidates, brief) {
  return candidates.map((candidate) => ({
    ...candidate,
    status: candidate.id === 'c01' ? 'review' : 'queued',
    assessment: candidate.id === 'c01' ? assessCreator(candidate, candidates, brief) : null,
    history: candidate.id === 'c01' ? [{ title: 'Profile checks completed', detail: 'Sample run · rubric ' + brief.rubric }] : [],
  }));
}
