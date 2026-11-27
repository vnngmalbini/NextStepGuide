// Shared public-site navigation. Header, drawer, footer, and mobile bar
// all read this so labels and destinations cannot drift apart.
// Only routes that already exist (or are added in this same change) belong here.

export const PUBLIC_NAV = [
  {
    label: 'Home',
    to: '/',
    icon: 'home',
  },
  {
    label: 'Explore',
    to: '/career-quiz',
    prefixes: ['/career-quiz', '/career-fields', '/careers', '/courses', '/institutions', '/scholarships', '/forms', '/sponsorship'],
    children: [
      { label: 'Career Discovery', to: '/career-quiz', icon: 'psychology' },
      { label: 'Explore Careers', to: '/career-fields', icon: 'work' },
      { label: 'Educational Institutions', to: '/institutions', icon: 'school' },
      { label: 'Programme Directory', to: '/programmes', icon: 'menu_book' },
      { label: 'Scholarships', to: '/scholarships', icon: 'emoji_events' },
      { label: 'Admission Portals & Forms', to: '/forms', icon: 'assignment' },
    ],
  },
  {
    label: 'Learn',
    to: '/learning',
    prefixes: ['/learning', '/books', '/growth-librarian', '/opportunities', '/stories', '/ai-chat'],
    children: [
      { label: 'Learning Resources', to: '/learning', icon: 'menu_book' },
      { label: 'Books and Recommendations', to: '/books', icon: 'auto_stories' },
      { label: 'Learning Opportunities', to: '/opportunities', icon: 'explore' },
      { label: 'Real Stories', to: '/stories', icon: 'format_quote' },
      { label: 'AI Career Counsellor', to: '/ai-chat', icon: 'smart_toy' },
    ],
  },
  {
    label: 'About',
    to: '/about',
    prefixes: ['/about', '/how-it-works', '/help', '/contact', '/partners'],
    children: [
      { label: 'About NextStepGuide', to: '/about', icon: 'info' },
      { label: 'How It Works', to: '/how-it-works', icon: 'timeline' },
      { label: 'Help Centre', to: '/help', icon: 'support_agent' },
      { label: 'Contact Us', to: '/contact', icon: 'mail' },
    ],
  },
]

export const MOBILE_BOTTOM_NAV = [
  { label: 'Home', to: '/', icon: 'home' },
  { label: 'Careers', to: '/career-quiz', icon: 'work', prefixes: ['/career-quiz', '/career-fields', '/careers'] },
  { label: 'Schools', to: '/institutions', icon: 'account_balance', prefixes: ['/institutions', '/courses'] },
  { label: 'Funding', to: '/scholarships', icon: 'school', prefixes: ['/scholarships'] },
]

export const FOOTER_GROUPS = [
  {
    title: 'Explore',
    links: [
      { label: 'Career Discovery', to: '/career-quiz' },
      { label: 'Explore Careers', to: '/career-fields' },
      { label: 'Educational Institutions', to: '/institutions' },
      { label: 'Scholarships', to: '/scholarships' },
      { label: 'AI Career Counsellor', to: '/ai-chat' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Learning Resources', to: '/learning' },
      { label: 'Books and Recommendations', to: '/books' },
      { label: 'Learning Opportunities', to: '/opportunities' },
      { label: 'Real Stories', to: '/stories' },
      { label: 'Admission Forms', to: '/forms' },
    ],
  },
  {
    title: 'Organisation',
    links: [
      { label: 'About NextStepGuide', to: '/about' },
      { label: 'How it works', to: '/how-it-works' },
      { label: 'Donate', to: '/donate' },
      { label: 'Partners', to: '/partners' },
      { label: 'Contact', to: '/contact' },
    ],
  },
]

export function pathIsActive(pathname, to, prefixes = []) {
  if (to === '/') return pathname === '/'
  if (pathname === to || pathname.startsWith(`${to}/`)) return true
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}
