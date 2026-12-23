const cleanHandle = (handle) => handle.trim().replace(/^@+/, '').toLowerCase();
const cleanCopy = (copy) => copy.trim().toLowerCase().replace(/\s+/g, ' ');
const day = 86_400_000;
const check = (label, tone, description) => ({ label, tone, description });

export function contactBlock(record, records) {
  if (record.optedOut) return { label: 'Do not contact', reason: 'The contact history records an opt-out.' };
  const duplicate = records.find((candidate) => candidate.id !== record.id
    && candidate.platform === record.platform && cleanHandle(candidate.handle) === cleanHandle(record.handle));
  if (duplicate) return { label: 'Check duplicate', reason: `The same ${record.platform} handle is listed for ${duplicate.name}.` };
  return null;
}

export function assessCreator(record, records, brief) {
  const observed = Date.parse(record.observedOn);
  const age = Math.floor((Date.parse(brief.asOf) - observed) / day);
  if (!Number.isFinite(age) || age < 0 || new Date(observed).toISOString().slice(0, 10) !== record.observedOn) {
    throw new Error('Check the evidence date, then run the checks again.');
  }

  const block = contactBlock(record, records);
  const hasClip = Boolean(record.sampleTitle.trim() && record.sampleNote.trim());
  const clipFit = hasClip && brief.topics.includes(record.topic) && brief.formats.includes(record.format);
  const hasBackground = Boolean(record.background && record.profileNote.trim());
  const backgroundFit = hasBackground && brief.backgrounds.includes(record.background);
  const checks = [
    hasClip
      ? check('Video sample', clipFit ? 'good' : 'concern', `“${record.sampleTitle}” · ${record.sampleNote}`)
      : check('Video sample', 'caution', 'No clip observation recorded. One current profile signal can still justify contact.'),
    hasBackground
      ? check('Profile signal', backgroundFit ? 'good' : 'caution', `${record.background} · ${record.profileNote}`)
      : check('Profile signal', 'caution', 'Background is unconfirmed. Check it on the call if the clip supports contact.'),
    check('Evidence date', age <= 30 ? 'good' : 'caution', age <= 30
      ? `Observed ${age === 0 ? 'on the sample date' : `${age} days before the sample date`}.`
      : `Observed ${age} days before the sample date. Refresh the evidence before reaching out.`),
    block
      ? check('Contact history', 'concern', block.reason)
      : check('Contact history', 'good', 'No exact handle collision on this channel or opt-out in the sample queue.'),
  ];
  if (block) return { label: block.label, tone: 'concern', next: block.reason, checks };
  if (age > 30) return { label: 'Refresh evidence', tone: 'caution', next: 'Find a current clip or profile signal before approving an invitation.', checks };
  if (clipFit || backgroundFit) {
    return { label: 'Contact suggested', tone: 'good', next: 'Review the invitation. Confirm goals, availability and fit in a quick call after a reply.', checks };
  }
  return { label: 'Find a stronger signal', tone: 'caution', next: 'Look for a relevant sample or documented profile experience before inviting this creator.', checks };
}

export function draftInvitation(record, brief) {
  const first = record.name.split(' ')[0];
  const reason = record.sampleTitle && record.sampleNote
    && brief.topics.includes(record.topic) && brief.formats.includes(record.format)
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

export function outreachUpdate(record, records, action, copy = '') {
  const block = contactBlock(record, records);
  const message = copy.trim();
  switch (action) {
    case 'initial':
      if (block || record.status !== 'approved' || !record.draft?.trim() || repeatedCopy(record, records, record.draft)) return null;
      return { status: 'contacted', followUpDue: false, title: 'Initial outreach simulated', detail: record.draft };
    case 'advance':
      if (block || record.status !== 'contacted' || record.followUpDue) return null;
      return { followUpDue: true, title: 'Simulated 24 hours elapsed', detail: 'No reply in the sample scenario. One follow-up is available.' };
    case 'followup':
      if (block || record.status !== 'contacted' || !record.followUpDue || !message
        || repeatedCopy(record, records, message) || (record.draft && cleanCopy(record.draft) === cleanCopy(message))) return null;
      return { status: 'followed', followUpDue: false, followUpCopy: message, title: 'Follow-up simulated', detail: message };
    case 'reply':
      if (!['contacted', 'followed'].includes(record.status)) return null;
      return { status: 'replied', followUpDue: false, title: 'Sample reply logged', detail: 'Next owner: Growth. Arrange a quick call.' };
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
