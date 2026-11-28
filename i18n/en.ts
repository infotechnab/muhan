// English text. Every key here must also exist in ne.ts (TypeScript checks this).
const en = {
  common: {
    guest: 'Guest',
    friend: 'friend',
    loading: 'Loading…',
    retry: 'Try again',
  },
  tabs: {
    home: 'Home',
    learn: 'Learn',
    profile: 'Profile',
  },
  language: {
    label: 'Language',
  },
  login: {
    title: 'Live safely with wildlife',
    subtitle:
      "Learn how to live safely alongside Nepal's wildlife, and test what you know about conservation and national parks.",
    google: 'Continue with Google',
    guest: 'Continue as guest',
    footnote: 'Guests can play, but scores are only saved when you sign in.',
  },
  home: {
    greeting: 'Hello, {{name}}',
    intro: 'Learn how to stay safe around wildlife, one quiz at a time.',
    progressTitle: 'Your progress',
    gamesPlayed: 'Games played',
    averageScore: 'Average score',
    guestNote:
      'You are playing as a guest, so your scores are not saved. Sign in with Google to keep them.',
    startGame: 'Start a new game',
  },
  overview: {
    title: 'Human–wildlife conflict',
    total: 'conflicts recorded so far',
    bySpecies: 'By animal',
    other: 'Other animals',
    speciesLabel: '{{name}}: {{count}}',
    showAll: 'Show all animals',
    showFewer: 'Show fewer',
    empty: 'No conflicts have been recorded yet.',
    loading: 'Loading conflict data…',
    error: "Couldn't load conflict data. Check your connection.",
    disclaimer:
      "Collected for research. It may be incomplete and does not include the Government of Nepal's human–wildlife conflict data.",
  },
  learn: {
    title: 'Choose your quiz',
    subtitle: '10 questions. Some have more than one right answer.',
    quizLanguage: 'Quiz language',
    region: 'Region',
    regions: {
      tarai: 'Tarai Arc Landscape',
      hill: 'Hill Region',
      mountain: 'Mountain Region',
      national: 'National',
    },
    start: 'Start quiz',
    pickRegion: 'Pick a region to start',
  },
  game: {
    leave: 'Leave quiz',
    progress: 'Question {{current}} of {{total}}',
    noQuestionsTitle: 'No questions to show',
    noQuestionsBody: "We couldn't load questions for this region. Check your connection and try again.",
    backToOptions: 'Back to quiz options',
    loading: 'Loading question…',
    selectAll: 'Select all that apply.',
    selectOne: 'Select one answer.',
    didYouKnow: 'Did you know?',
    previous: 'Previous',
    next: 'Next question',
    finish: 'Finish',
  },
  results: {
    title: 'Quiz complete',
    excellent: 'Excellent! You are a wildlife expert.',
    great: 'Great job! You know your wildlife well.',
    good: 'Good effort! Keep learning about wildlife.',
    keepGoing: "Keep practising. There's more to learn!",
    summary: 'You got {{score}} of {{total}} questions right',
    correct: 'Correct',
    incorrect: 'Incorrect',
    questions: 'Questions',
    guestNote: 'Playing as a guest, so this score is not saved.',
    playAgain: 'Play again',
    home: 'Back to home',
  },
  profile: {
    guestSubtitle: 'Playing as a guest',
    gamesPlayed: 'Games played',
    correctAnswers: 'Correct answers',
    averageScore: 'Average score',
    help: 'Help and feedback',
    about: 'About Muhan',
    signOut: 'Sign out',
    leaveGuest: 'Leave guest mode',
  },
  notFound: {
    title: 'Not found',
    body: "This screen doesn't exist.",
    home: 'Go to the home screen',
  },
};

export type Translation = typeof en;

export default en;
