// Shared public-site navigation. Header, drawer and footer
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
      { label: 'Find my career', to: '/career-quiz', icon: 'psychology' },
      { label: 'See all jobs', to: '/career-fields', icon: 'work' },
      { label: 'Schools', to: '/institutions', icon: 'school' },
      { label: 'Courses', to: '/programmes', icon: 'menu_book' },
      { label: 'Scholarships', to: '/scholarships', icon: 'emoji_events' },
      { label: 'School forms', to: '/forms', icon: 'assignment' },
    ],
  },
  {
    label: 'Learn',
    to: '/learning',
    prefixes: ['/learning', '/books', '/growth-librarian', '/opportunities', '/stories', '/ai-chat'],
    children: [
      { label: 'Free lessons', to: '/learning', icon: 'menu_book' },
      { label: 'Books', to: '/books', icon: 'auto_stories' },
      { label: 'Internships and more', to: '/opportunities', icon: 'explore' },
      { label: 'Real stories', to: '/stories', icon: 'format_quote' },
      { label: 'Talk to a counsellor', to: '/ai-chat', icon: 'support_agent' },
    ],
  },
  {
    label: 'About',
    to: '/about',
    prefixes: ['/about', '/how-it-works', '/help', '/contact', '/partners'],
    children: [
      { label: 'About us', to: '/about', icon: 'info' },
      { label: 'How it works', to: '/how-it-works', icon: 'timeline' },
      { label: 'Get help', to: '/help', icon: 'support_agent' },
      { label: 'Contact us', to: '/contact', icon: 'mail' },
    ],
  },
]

export const FOOTER_GROUPS = [
  {
    title: 'Explore',
    links: [
      { label: 'Find my career', to: '/career-quiz' },
      { label: 'See all jobs', to: '/career-fields' },
      { label: 'Schools', to: '/institutions' },
      { label: 'Scholarships', to: '/scholarships' },
      { label: 'Talk to a counsellor', to: '/ai-chat' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Free lessons', to: '/learning' },
      { label: 'Books', to: '/books' },
      { label: 'Internships and more', to: '/opportunities' },
      { label: 'Real stories', to: '/stories' },
      { label: 'School forms', to: '/forms' },
    ],
  },
  {
    title: 'Organisation',
    links: [
      { label: 'About us', to: '/about' },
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
