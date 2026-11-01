import { getDashboardMetaForUser } from '../../config/dashboardNav'

// Keep in step with ASSISTANT_NAME in Backend/helpcentre/site_assistant.py.
export const ASSISTANT_NAME = 'NextStepGuide Assistant'
export const MAX_MESSAGE_LENGTH = 1000

export const WELCOME_MESSAGE = `Hi! 👋 Welcome to NextStepGuide.\n\nI'm your ${ASSISTANT_NAME}, here to help you discover careers that suit you, explore the courses and schools that lead to them, find scholarships, and navigate the platform.\n\nWhat would you like help with today?`

export const SUGGESTIONS = [
  'Help me discover a career that suits me.',
  'How does NextStepGuide work?',
  'Where can I find scholarships?',
  'How do I use NextStepGuide?',
  'I need help with my account.',
]

export const ERROR_MESSAGES = {
  unavailable: "I'm having trouble responding right now. Please try again in a moment.",
  offline: "You seem to be offline. Check your internet connection and try again. NextStepGuide's saved pages will still work.",
  timeout: 'That took longer than expected. Please try sending your message again.',
  rateLimited: "You're sending messages quite quickly. Please wait a minute, then try again.",
}

// Used only when the AI reply fails, so the user still gets somewhere
// useful. These are plain keyword matches, not AI - the copy says so.
const FALLBACK_TOPICS = [
  {
    keywords: ['scholarship', 'grant', 'fund', 'bursary', 'fees', 'sponsor'],
    links: [
      { label: 'Scholarship Hub', to: '/scholarships' },
      { label: 'Sponsorship', to: '/sponsorship' },
    ],
  },
  {
    keywords: ['career', 'course', 'study', 'job', 'programme', 'program', 'university', 'shs'],
    links: [
      { label: 'Career Discovery Quiz', to: '/career-quiz' },
      { label: 'Forms Marketplace', to: '/forms' },
    ],
  },
  {
    keywords: ['form', 'apply', 'application', 'admission'],
    links: [{ label: 'Forms Marketplace', to: '/forms' }],
  },
  {
    keywords: ['how', 'nextstepguide', 'dera', 'work', 'about', 'use'],
    links: [
      { label: 'How It Works', to: '/how-it-works' },
      { label: 'About NextStepGuide', to: '/about' },
    ],
  },
]

function accountLinks(user) {
  const meta = getDashboardMetaForUser(user)
  if (!meta) {
    return [
      { label: 'Log in', to: '/login' },
      { label: 'Sign up', to: '/signup' },
    ]
  }
  const settings = { label: 'Settings', to: `/dashboard/${user.role}/settings` }
  // Admins have no profile page (see dashboardRoutes.jsx).
  return user.role === 'admin' ? [settings] : [{ label: 'Profile', to: `/dashboard/${user.role}/profile` }, settings]
}

export function getFallbackLinks(message, user) {
  const text = message.toLowerCase()
  if (['account', 'login', 'log in', 'sign', 'password', 'profile'].some((word) => text.includes(word))) {
    return accountLinks(user)
  }
  const topic = FALLBACK_TOPICS.find(({ keywords }) => keywords.some((word) => text.includes(word)))
  return topic ? topic.links : [
    { label: 'Help Centre', to: '/help' },
    { label: 'Contact Us', to: '/contact' },
  ]
}
