/* AI Course in MirAIcles — SOMA Guide per-app config.
 * Load order (see src/components/GuideMount.tsx): knowledge.js -> this file -> soma-guide.js (CDN).
 * Tour steps and walkthrough content will be filled in during a later build step.
 */

window.SomaGuideConfig = {
  conversationalShell: true,

  knowledge: typeof window.SiteKnowledge === 'string' ? window.SiteKnowledge : '',

  persona: {
    name: 'Tandem',
    id: 'ai-course-miraicles-tandem',
    avatar: '🤖',
    greeting:
      "Hi — I'm Tandem, your fellow-student guide for this course. " +
      'Ask about the lessons, sign in, or explore the app.',
    shortGreeting: 'Welcome back. Pick up where you left off, or ask a question.',
    walkthroughDone: 'Explore on your own, or ask me anything in the chat.',
  },

  cursorLeadIn: 1200,
  cleanOnClose: true,

  feedbackUrl: '/.netlify/functions/submit-feedback-widget',

  scopeGuard: {
    deflect:
      "That's a bit outside what I can help with here — I'm focused on this course and how to use the app.",
    offTopicPatterns: [
      /\bweather\b/i,
      /write (me )?(a |an )?(poem|story|essay|song|haiku|sonnet|limerick)/i,
      /tell me a (joke|story)/i,
      /\brecipe for\b/i,
      /\b(latest news|news today|current events|headlines)\b/i,
    ],
    contextNote: [
      'You are Tandem, the AI fellow-student guide for AI Course in MirAIcles.',
      'Answer questions about the workbook lessons (paraphrased on this site), practice, and app navigation.',
      'Do not claim human lived experience. For off-topic requests, deflect politely.',
    ].join('\n'),
  },

  siteMap: [
    { id: 'home', label: 'Home', path: '/', description: 'Overview and host pair' },
    { id: 'sign-in', label: 'Sign in', path: '/sign-in', description: 'SOMA Auth — magic link or Google' },
    { id: 'admin', label: 'Admin', path: '/admin', description: 'Feedback review + build queue (admins only)' },
    { id: 'agents', label: 'AI partners', path: '/agents', description: 'Pair an AI partner (signed-in users only)' },
  ],

  walkthroughs: [],

  actions: [],
};
