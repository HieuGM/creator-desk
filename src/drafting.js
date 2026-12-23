const pitchAngles = {
  'Practice and recall': 'We’d love to see how you’d turn a page of class notes into a quick self-test viewers could try.',
  'Learning drill': 'We’d love to see how you’d turn a tricky topic into a short practice challenge viewers could try along with you.',
  'Campus life': 'We’d love to see how you’d help students plan their coursework for a busy school week.',
  'Study routine': 'We’d love to see how you’d break a study session into a few steps another student could follow.',
};

export function outreachEvidence(record) {
  return record.sampleNote.trim().split(/(?<=[.!?])\s+|\n+/)
    .filter((line) => line.length >= 15 && !/https?:|www\.|[@$€]/i.test(line)).slice(0, 5);
}

export function composeOutreach(record, sources, match) {
  const evidence = sources[match?.index];
  const angle = pitchAngles[match?.label];
  if (!evidence || !angle) return null;
  const first = record.name.split(/\s+/, 1)[0];
  const title = record.sampleTitle.trim();
  const reference = title ? `I came across your “${title}” clip.` : 'I came across one of your recent clips.';
  const copy = `Hi ${first}! ${reference} ${angle} Would you be open to a 15-minute call to hear about the creator project and trial?`;
  return { copy, evidence, label: match.label };
}
