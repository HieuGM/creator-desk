export const clipExamples = [
  ['Study routine', 'A student walks through a repeatable study routine, explains how to revise for an exam, and shows their process.', true],
  ['Practice and recall', 'An original demonstration of active recall that turns lecture notes into flashcards, practice questions, and retrieval prompts.', true],
  ['Campus life', 'A student explains how they organize coursework, plan their week, or use their desk and course notes to show a study workflow.', true],
  ['Learning drill', 'A creator teaches a short learning exercise with specific steps, asks viewers a practice question, then works through the answer.', true],
  ['Fitness content', 'A gym workout montage shows lifting, strength exercises, diet, or gym equipment without a learning workflow.', false],
  ['Decor or ambience', 'An aesthetic dorm room, desk setup, or study-with-me montage shows atmosphere and decor without explaining how to study.', false],
  ['Reshared content', 'The account reposts another creator’s tutorial or curates clips without making an original example of its own.', false],
  ['Product promotion', 'A campus-themed ad shows packaging, product deals, or a discount code instead of demonstrating a useful student workflow.', false],
  ['General lifestyle content', 'A creator makes fashion, food, entertainment, or general lifestyle videos without a student workflow.', false],
];

export const replyExamples = [
  ['interested', 'Sounds good, I’m in. I am available this week. Can we find a time for the call?', 'interested'],
  ['interested', 'I would be happy to chat and learn about the trial. How about Wednesday afternoon?', 'interested'],
  ['details', 'Could you send over the brief, deliverables and compensation before I decide?', 'details'],
  ['details', 'Can you share what this collaboration involves and whether the trial is paid?', 'details'],
  ['details', 'What would I need to make and how much time would the project take?', 'details'],
  ['later', 'I am interested but cannot take on anything right now. Maybe next month when my exams are over.', 'later'],
  ['later', 'I am booked this term. Could you check back after finals?', 'later'],
  ['decline', 'Thanks for reaching out, but I will pass on this project. Good luck with it.', 'decline'],
  ['decline', 'This collaboration is not a fit for me. I’m going to decline the opportunity.', 'decline'],
  ['optout', 'Please stop messaging me. Remove my account from your contact list.', 'optout'],
  ['review', 'Thanks for the message. I will take a look.', 'review'],
  ['review', 'Okay, I received your message.', 'review'],
];

export function rankedExamples(vector, referenceVectors, examples) {
  return referenceVectors.map((reference, index) => ({
    label: examples[index][0],
    group: examples[index][2],
    similarity: reference.reduce((sum, value, dimension) => sum + value * vector[dimension], 0),
  })).sort((left, right) => right.similarity - left.similarity);
}

export function decisiveMatch(vector, referenceVectors, examples, minimum, margin) {
  const ranked = rankedExamples(vector, referenceVectors, examples);
  const first = ranked[0];
  const alternative = ranked.find((item) => item.group !== first.group);
  return first.similarity >= minimum && first.similarity - alternative.similarity >= margin ? first : null;
}

export function evidenceConcern(note) {
  if (/\b(?:reposts?|reposted|reposting|reuploads?|reuploaded|reshare[ds]?)\s+(?:clips?\s+from\s+)?(?:another|other|someone|existing)|\b(?:no|without)\s+(?:any\s+)?original\s+(?:demo|content|material|footage)/i.test(note)) {
    return 'The note describes reused material or lacks original footage. Check who made the example.';
  }
  if (/\b(?:no|without)\s+(?:any\s+)?(?:walkthrough|spoken explanation|explanation|learning method|demonstration)|\bonly\s+(?:shows?|features?)\s+(?:the\s+)?(?:packaging|discount|decor)|\bstatic\s+(?:aesthetic\s+)?(?:desk\s+)?montage/i.test(note)) {
    return 'The note describes a clip without a walkthrough or useful demonstration. Look for a clearer example.';
  }
  return '';
}
