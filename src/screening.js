const cleanHandle = (handle) => handle.trim().replace(/^@+/, '').toLowerCase();
const day = 86_400_000;

const check = (label, tone, description) => ({ label, tone, description });

export function assessCreator(creator, records, brief) {
  const observed = Date.parse(creator.observedOn);
  const age = Math.floor((Date.parse(brief.asOf) - observed) / day);
  if (!Number.isFinite(age) || age < 0 || (creator.views !== null && (!Number.isSafeInteger(creator.views) || creator.views < 0))) {
    throw new Error('Check the evidence date and average views, then run the checks again.');
  }

  const match = records.find((record) => record.id !== creator.id
    && record.platform === creator.platform && cleanHandle(record.handle) === cleanHandle(creator.handle));
  const hasAudience = creator.markets.length > 0 && creator.audienceNote.trim().length > 0;
  const marketFit = creator.markets.some((market) => brief.markets.includes(market));
  const hasSample = creator.sampleTitle.trim().length > 0 && creator.sampleNote.trim().length > 0;
  const topicFit = Boolean(creator.topic) && brief.topics.includes(creator.topic);
  const formatFit = Boolean(creator.format) && brief.formats.includes(creator.format);
  const missing = !hasAudience || !hasSample || !creator.topic || !creator.format;
  const claim = /\b(?:guaranteed (?:grades|results|a\+)|do(?:es)? (?:your|my) homework|cheat(?:ing)? (?:on|in) (?:your |my )?(?:exams?|tests?))\b/i
    .exec(creator.sampleNote)?.[0];

  const checks = [
    hasAudience
      ? check('Audience', marketFit ? 'good' : 'concern', `Audience note · ${creator.markets.join(', ')} ${marketFit ? 'includes a campaign market' : 'is outside the campaign markets'}. ${creator.audienceNote}`)
      : check('Audience', 'caution', 'Audience note · Add a source and at least one audience market to verify fit.'),
    hasSample && creator.topic && creator.format
      ? check('Content fit', topicFit && formatFit ? 'good' : 'concern', `Clip note · “${creator.sampleTitle}” is tagged ${creator.topic} and ${creator.format}. ${creator.sampleNote}`)
      : check('Content fit', 'caution', 'Clip note · Add a title, observation, topic and format before judging fit.'),
    check('Evidence age', age <= 30 ? 'good' : 'caution', `Evidence log · ${age === 0 ? 'Logged today' : `Logged ${age} days ago`} against the sample campaign date. ${age > 30 ? 'Refresh the evidence.' : 'Within the 30-day review window.'}`),
    match
      ? check('Identity', 'caution', `Queue · The same ${creator.platform} handle is listed for ${match.name}. Reconcile the records before proceeding.`)
      : check('Identity', 'good', 'Queue · No exact handle match on this platform in the sample queue.'),
  ];

  if (claim) checks.unshift(check('Claim to verify', 'caution', `Clip note · The phrase “${claim}” needs a human check in context.`));

  if (match) return { label: 'Check duplicate', tone: 'caution', next: `Compare with ${match.name} and choose which record to keep.`, checks };
  if (claim) return { label: 'Verify the claim', tone: 'caution', next: 'Read the clip note in context and check the campaign’s claim boundaries.', checks };
  if (missing || age > 30) {
    const next = !hasAudience ? 'Request a current audience note with market breakdown.' : age > 30
      ? 'Refresh the audience or clip evidence before reviewing fit.' : 'Complete the clip evidence before making a shortlist decision.';
    return { label: 'Needs evidence', tone: 'caution', next, checks };
  }
  if (!marketFit || !topicFit || !formatFit) {
    return { label: 'Consider passing', tone: 'concern', next: 'Check the mismatch against the brief. Add a note if you decide to shortlist.', checks };
  }
  return { label: 'Shortlist suggested', tone: 'good', next: 'Review the evidence and decide whether this creator moves to the shortlist.', checks };
}

export function initializeRecords(candidates, brief) {
  return candidates.map((candidate) => ({
    ...candidate,
    status: candidate.id === 'c01' ? 'review' : 'queued',
    assessment: candidate.id === 'c01' ? assessCreator(candidate, candidates, brief) : null,
    history: candidate.id === 'c01' ? [{ title: 'Screening checks completed', detail: 'Sample run · rubric ' + brief.rubric }] : [],
  }));
}
