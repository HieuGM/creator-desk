export const program = {
  name: 'Campus Creator Program',
  summary: 'Find creators who can show a useful student workflow in a short vertical video.',
  topics: ['study skills', 'campus life', 'student productivity'],
  formats: ['face-to-camera', 'voiceover demo'],
  backgrounds: ['Media & communications', 'Campus community', 'Short-form video'],
  rubric: 'v4.0',
  asOf: '2026-12-22',
};

export const candidates = [
  {
    id: 'c01', name: 'Maya Chen', handle: '@maya.studydesk', platform: 'TikTok', color: 'peach',
    background: 'Media & communications', profileNote: 'Portfolio lists student media projects and short tutorials.',
    topic: 'study skills', format: 'face-to-camera', observedOn: '2026-12-18',
    sampleTitle: 'How I test myself after every lecture',
    sampleNote: 'Maya shows the question she got wrong, walks through her study method and narrates a short screen recording.',
  },
  {
    id: 'c02', name: 'Leo Park', handle: '@leostudyloop', platform: 'Instagram', color: 'yellow',
    background: 'Short-form video', profileNote: 'Portfolio includes a recurring series of student productivity clips.',
    topic: 'student productivity', format: 'voiceover demo', observedOn: '2026-12-19',
    sampleTitle: 'A three-minute revision routine',
    sampleNote: 'Leo uses his own lecture notes to demonstrate a short self-testing session with voiceover.',
  },
  {
    id: 'c03', name: 'Nina Torres', handle: '@nina.notes', platform: 'Facebook', color: 'lavender',
    background: '', profileNote: '',
    topic: '', format: '', observedOn: '2026-12-14',
    sampleTitle: 'How I plan finals week',
    sampleNote: 'Nina walks through her course timetable, turns each exam topic into a short study block, and shows how she schedules review between classes.',
  },
  {
    id: 'c04', name: 'Owen Bell', handle: '@owen.moves', platform: 'TikTok', color: 'sky',
    background: '', profileNote: 'The available profile sample is a gym montage.',
    topic: 'fitness', format: 'montage', observedOn: '2026-12-17',
    sampleTitle: 'Three moves for leg day',
    sampleNote: 'Gym montage with music and on-screen exercise names. There is no spoken explanation or product walkthrough.',
  },
  {
    id: 'c05', name: 'Jules Rivera', handle: '@jules.revises', platform: 'TikTok', color: 'mint',
    background: 'Campus community', profileNote: 'Profile links to short explainers produced for a student club.',
    topic: 'study skills', format: 'voiceover demo', observedOn: '2026-12-12',
    sampleTitle: 'Going from slides to flashcards',
    sampleNote: 'A simple voiceover demo with the slides, cards and a recall question visible in one take.',
  },
  {
    id: 'c06', name: 'Leo P.', handle: '@LeoStudyLoop', platform: 'Instagram', color: 'yellow',
    background: 'Campus community', profileNote: 'A second scout logged the profile from a student project list.',
    topic: 'study skills', format: 'face-to-camera', observedOn: '2026-12-20',
    sampleTitle: 'Testing myself between classes',
    sampleNote: 'A second sourcing batch lists a short explanation of a self-testing session.',
  },
  {
    id: 'c07', name: 'Sam Okafor', handle: '@samlearns', platform: 'Facebook', color: 'rose',
    background: 'Short-form video', profileNote: 'Profile includes short how-to clips.',
    topic: 'student productivity', format: 'voiceover demo', observedOn: '2026-10-04',
    sampleTitle: 'My two-tab study setup',
    sampleNote: 'Sam narrates using a timer and a notes app in split screen.',
  },
  {
    id: 'c08', name: 'Ivy Morgan', handle: '@ivy.campus', platform: 'TikTok', color: 'lavender', optedOut: true,
    background: 'Campus community', profileNote: 'Sample history records a request to stop outreach.',
    topic: 'campus life', format: 'face-to-camera', observedOn: '2026-12-18',
    sampleTitle: 'A day between classes',
    sampleNote: 'Ivy shows the library, course notes and student group projects.',
  },
];
