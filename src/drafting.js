const stopWords = new Set([
  'about', 'after', 'also', 'and', 'before', 'being', 'clip', 'could', 'from', 'have', 'into', 'just',
  'liked', 'like', 'made', 'more', 'note', 'only', 'really', 'short', 'show', 'showed', 'shows',
  'some', 'than', 'that', 'their', 'them', 'then', 'there', 'they', 'this', 'using', 'very', 'video',
  'when', 'which', 'while', 'with', 'work', 'would', 'your', 'you',
]);

const stem = (word) => {
  if (word === 'used') return 'use';
  return word.length > 4 ? word.replace(/(?:ing|ed|(?<!s)s)$/, '') : word;
};
const tokens = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []);
const glueTerms = new Set(['clear', 'explain', 'step', 'through', 'walk', 'share', 'great', 'useful', 'practical', 'helpful', 'turn', 'use']);

export function draftEvidence(record) {
  if (record.sampleNote.trim()) {
    return [record.sampleTitle && `Clip: ${record.sampleTitle}`, record.sampleNote].filter(Boolean).join('. ').slice(0, 550);
  }
  return record.profileNote.trim().slice(0, 550);
}

export function draftPrompts(evidence) {
  return [
    [
      { role: 'system', content: 'You write one short sentence about a video to the person who made it. Stick to the facts in the note.' },
      { role: 'user', content: `Video note: ${evidence}\nWrite one compliment about a concrete detail in that video.` },
    ],
    [
      { role: 'user', content: `Read this observation about a short video: ${evidence}\nWhat does the creator do in the video? Answer in one brief sentence addressed to the creator.` },
    ],
  ];
}

export function citationOptions(record) {
  const candidates = [
    record.sampleTitle && { kind: 'clip', text: record.sampleTitle.trim() },
    ...[record.sampleNote, record.profileNote].flatMap((note) =>
      note.trim().split(/(?<=[.!?])\s+/).map((text) => ({ kind: 'observation', text })),
    ),
  ];
  return candidates.filter((option) => option && option.text.length >= 8 && option.text.length <= 180
    && !/https?:|www\.|[@$€%]|\b(guarantee|followers|pricing)\b/i.test(option.text)).slice(0, 3);
}

export function openingFromCitation(citation) {
  const plain = citation.text.replace(/[.!?]+$/, '');
  if (citation.kind === 'clip') return `Your clip “${plain}” caught my eye while I was looking for creators for a student project.`;
  return `The detail “${plain}” caught my eye while I was reviewing your work.`;
}

export function validateOpening(raw, evidence) {
  const line = raw.trim().match(/^I liked how you[^!?\r\n.]{12,188}[.!](?=\s|$)/i)?.[0];
  if (!line) return null;
  if (line.length < 35 || line.length > 200 || !/^I liked how you\b/i.test(line)) return null;
  if (!/[.!]$/.test(line) || /https?:|www\.|[@$€%]|\b(pay|guarantee|viral|followers|pricing|brand deal)\b/i.test(line)) return null;
  const evidenceWords = new Set(tokens(evidence));
  const words = tokens(line);
  if (words.some((word) => /^\d/.test(word) && !evidenceWords.has(word))) return null;
  const sourceTerms = new Set([...evidenceWords].filter((word) => word.length > 3 && !stopWords.has(word)).map(stem));
  const contentTerms = words.filter((word) => word.length > 3 && !stopWords.has(word)).map(stem);
  if (contentTerms.some((term) => !sourceTerms.has(term) && !glueTerms.has(term))) return null;
  const specificTerms = new Set(contentTerms.filter((term) => sourceTerms.has(term)));
  return specificTerms.size >= 2 ? line : null;
}

export function invitationFromOpening(record, opening) {
  const first = record.name.split(/\s+/, 1)[0];
  return `Hi ${first}! ${opening} We’re looking for short videos showing a useful study habit or tool. Would you be open to a quick call about the project and trial?`;
}
