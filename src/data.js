export const campaign = {
  name: 'Study Sprint',
  summary: 'A 25–40 second demo of how students turn class notes into a quick practice quiz.',
  audience: 'English-speaking students in the US, UK or Canada',
  markets: ['US', 'UK', 'CA'],
  topics: ['study skills', 'campus life', 'student productivity'],
  formats: ['face-to-camera', 'voiceover demo'],
  rubric: 'v1.0',
  asOf: '2026-12-22',
};

export const candidates = [
  {
    id: 'c01', name: 'Maya Chen', handle: '@maya.studydesk', platform: 'TikTok', color: 'peach',
    views: 18400, markets: ['US', 'CA'], audienceNote: 'Creator media kit lists US and Canada as top markets and students as the core audience.',
    topic: 'study skills', format: 'face-to-camera', observedOn: '2026-12-18',
    sampleTitle: 'How I test myself after every lecture',
    sampleNote: 'Maya shows the question she got wrong, walks through her study method and narrates a short screen recording.',
  },
  {
    id: 'c02', name: 'Leo Park', handle: '@leostudyloop', platform: 'Instagram', color: 'yellow',
    views: 12300, markets: ['UK'], audienceNote: 'Sample audience report lists the UK first. Comments reference revision and university exams.',
    topic: 'student productivity', format: 'voiceover demo', observedOn: '2026-12-19',
    sampleTitle: 'A three-minute revision routine',
    sampleNote: 'Leo uses his own lecture notes to demonstrate a short self-testing session with voiceover.',
  },
  {
    id: 'c03', name: 'Nina Torres', handle: '@nina.notes', platform: 'YouTube', color: 'lavender',
    views: 8200, markets: [], audienceNote: '',
    topic: 'campus life', format: 'face-to-camera', observedOn: '2026-12-14',
    sampleTitle: 'What’s on my desk before finals',
    sampleNote: 'Nina speaks directly to camera and shows her notes. Audience geography was not included.',
  },
  {
    id: 'c04', name: 'Owen Bell', handle: '@owen.moves', platform: 'TikTok', color: 'sky',
    views: 49200, markets: ['US'], audienceNote: 'Media kit places most viewers in the US and lists gym routines as the main audience interest.',
    topic: 'fitness', format: 'montage', observedOn: '2026-12-17',
    sampleTitle: 'Three moves for leg day',
    sampleNote: 'Gym montage with music and on-screen exercise names. There is no spoken explanation or product walkthrough.',
  },
  {
    id: 'c05', name: 'Jules Rivera', handle: '@jules.revises', platform: 'Instagram', color: 'mint',
    views: 7100, markets: ['CA'], audienceNote: 'Recent creator kit lists Canadian university students as the largest audience segment.',
    topic: 'study skills', format: 'voiceover demo', observedOn: '2026-12-12',
    sampleTitle: 'Going from slides to flashcards',
    sampleNote: 'A simple voiceover demo with the slides, cards and a recall question visible in one take.',
  },
  {
    id: 'c06', name: 'Leo P.', handle: '@LeoStudyLoop', platform: 'Instagram', color: 'yellow',
    views: 18900, markets: ['US'], audienceNote: 'US is listed on a newer copy of a sample creator media kit.',
    topic: 'study skills', format: 'face-to-camera', observedOn: '2026-12-20',
    sampleTitle: 'Testing myself between classes',
    sampleNote: 'A second sourcing batch lists a short explanation of a self-testing session.',
  },
  {
    id: 'c07', name: 'Sam Okafor', handle: '@samlearns', platform: 'YouTube', color: 'rose',
    views: null, markets: ['US'], audienceNote: 'The last supplied audience report was collected in October.',
    topic: 'student productivity', format: 'voiceover demo', observedOn: '2026-10-04',
    sampleTitle: 'My two-tab study setup',
    sampleNote: 'Sam narrates using a timer and a notes app in split screen.',
  },
  {
    id: 'c08', name: 'Ivy Morgan', handle: '@ivy.campus', platform: 'Instagram', color: 'lavender',
    views: 6200, markets: ['UK'], audienceNote: 'UK students dominate the sample audience report.',
    topic: 'campus life', format: 'face-to-camera', observedOn: '2026-12-18',
    sampleTitle: 'How I finish essays overnight',
    sampleNote: 'On-screen copy promises guaranteed grades with an AI homework generator.',
  },
];
