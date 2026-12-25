// Pure data - no component imports here. DashboardLayout (menu and header)
// reads this directly; dashboardRoutes.jsx pairs these paths with page
// components for App.jsx. Keeping the two separate avoids a circular
// import between the layout and the pages that render it.
//
// `group` is the heading an item sits under in the menu. Items without one
// (Home) come first with no heading; "Account" goes to the foot of the menu.
export const DASHBOARD_META = {
  youth: {
    label: 'Young person',
    basePath: '/dashboard/youth',
    navItems: [
      { key: 'overview', label: 'Home', to: '/dashboard/youth', icon: 'home', end: true },
      { group: 'My future', key: 'career-quiz', label: 'Find my career', to: '/career-quiz', icon: 'psychology' },
      { group: 'My future', key: 'career-fields', label: 'See all jobs', to: '/career-fields', icon: 'work' },
      { group: 'My future', key: 'institutions', label: 'Schools', to: '/institutions', icon: 'account_balance' },
      { group: 'My future', key: 'opportunities', label: 'Internships and more', to: '/dashboard/youth/opportunities', icon: 'rocket_launch' },
      { group: 'Money for school', key: 'scholarships', label: 'Scholarships', to: '/scholarships', icon: 'school' },
      { group: 'Money for school', key: 'sponsorships', label: 'Help to pay for forms', to: '/dashboard/youth/sponsorships', icon: 'volunteer_activism' },
      { group: 'Money for school', key: 'forms-marketplace', label: 'School forms', to: '/forms', icon: 'assignment' },
      { group: 'Learn', key: 'learning', label: 'Free lessons', to: '/dashboard/youth/learning', icon: 'play_circle' },
      { group: 'Learn', key: 'self-development-library', label: 'Free books', to: '/dashboard/youth/self-development-library', icon: 'menu_book' },
      { group: 'Learn', key: 'growth-librarian', label: 'Find a book', to: '/growth-librarian', icon: 'search' },
      { group: 'Learn', key: 'reading-tracker', label: 'My reading', to: '/dashboard/youth/reading-tracker', icon: 'bookmark' },
      { group: 'Get help', key: 'messages', label: 'Messages', to: '/dashboard/youth/messages', icon: 'chat_bubble' },
      { group: 'Get help', key: 'ai-counsellor', label: 'Talk to a counsellor', to: '/ai-chat', icon: 'support_agent' },
      { group: 'Get help', key: 'mentorship', label: 'Mentors', to: '/dashboard/youth/mentorship', icon: 'diversity_3' },
      { group: 'Get help', key: 'real-stories', label: 'Real stories', to: '/stories', icon: 'auto_stories' },
      { group: 'Get help', key: 'help-centre', label: 'Help', to: '/help', icon: 'help' },
      { group: 'Account', key: 'profile', label: 'Profile', to: '/dashboard/youth/profile', icon: 'person' },
      { group: 'Account', key: 'settings', label: 'Settings', to: '/dashboard/youth/settings', icon: 'settings' },
    ],
  },
  counselor: {
    label: 'Counsellor',
    basePath: '/dashboard/counselor',
    navItems: [
      { key: 'overview', label: 'Home', to: '/dashboard/counselor', icon: 'home', end: true },
      { group: 'My students', key: 'youth', label: 'Students', to: '/dashboard/counselor/youth', icon: 'groups' },
      { group: 'My students', key: 'sessions', label: 'Meetings', to: '/dashboard/counselor/sessions', icon: 'event_available' },
      { group: 'My students', key: 'dropout-risk', label: 'Students at risk', to: '/dashboard/counselor/dropout-risk', icon: 'health_and_safety' },
      { group: 'Talk', key: 'expert-desk', label: 'Questions to answer', to: '/dashboard/counselor/expert-desk', icon: 'support_agent' },
      { group: 'Talk', key: 'messages', label: 'Messages', to: '/dashboard/counselor/messages', icon: 'chat_bubble' },
      { group: 'Results', key: 'reports', label: 'Reports', to: '/dashboard/counselor/reports', icon: 'analytics' },
      { group: 'More', key: 'real-stories', label: 'Real stories', to: '/stories', icon: 'auto_stories' },
      { group: 'Account', key: 'profile', label: 'Profile', to: '/dashboard/counselor/profile', icon: 'person' },
      { group: 'Account', key: 'settings', label: 'Settings', to: '/dashboard/counselor/settings', icon: 'settings' },
    ],
  },
  donor: {
    label: 'Sponsor',
    basePath: '/dashboard/donor',
    navItems: [
      { key: 'overview', label: 'Home', to: '/dashboard/donor', icon: 'home', end: true },
      { group: 'Giving', key: 'donations', label: 'My donations', to: '/dashboard/donor/donations', icon: 'volunteer_activism' },
      { group: 'Giving', key: 'sponsorships', label: 'Help pay for forms', to: '/dashboard/donor/sponsorships', icon: 'assignment' },
      { group: 'Giving', key: 'projects', label: 'Projects I support', to: '/dashboard/donor/projects', icon: 'handshake' },
      { group: 'Results', key: 'impact', label: 'My impact', to: '/dashboard/donor/impact', icon: 'insights' },
      { group: 'Talk', key: 'messages', label: 'Messages', to: '/dashboard/donor/messages', icon: 'chat_bubble' },
      { group: 'Talk', key: 'real-stories', label: 'Real stories', to: '/stories', icon: 'auto_stories' },
      { group: 'Account', key: 'profile', label: 'Profile', to: '/dashboard/donor/profile', icon: 'person' },
      { group: 'Account', key: 'settings', label: 'Settings', to: '/dashboard/donor/settings', icon: 'settings' },
    ],
  },
  admin: {
    label: 'Admin',
    basePath: '/dashboard/admin',
    navItems: [
      { key: 'overview', label: 'Home', to: '/dashboard/admin', icon: 'home', end: true },
      { group: 'People', key: 'users', label: 'Users', to: '/dashboard/admin/users', icon: 'manage_accounts' },
      { group: 'People', key: 'mentors', label: 'Mentors', to: '/dashboard/admin/mentors', icon: 'diversity_3' },
      { group: 'People', key: 'expert-desk', label: 'Questions to answer', to: '/dashboard/admin/expert-desk', icon: 'support_agent' },
      { group: 'People', key: 'messages', label: 'Messages', to: '/dashboard/admin/messages', icon: 'chat_bubble' },
      { group: 'Schools', key: 'institutions', label: 'Schools', to: '/dashboard/admin/institutions', icon: 'account_balance' },
      { group: 'Schools', key: 'programme-imports', label: 'Course updates', to: '/dashboard/admin/programme-imports', icon: 'sync' },
      { group: 'Money', key: 'scholarships', label: 'Scholarships', to: '/dashboard/admin/scholarships', icon: 'school' },
      { group: 'Money', key: 'donations', label: 'Donations', to: '/dashboard/admin/donations', icon: 'payments' },
      { group: 'Money', key: 'sponsorships', label: 'Help to pay for forms', to: '/dashboard/admin/sponsorships', icon: 'volunteer_activism' },
      { group: 'Money', key: 'forms-marketplace', label: 'School forms', to: '/forms', icon: 'assignment' },
      { group: 'What young people see', key: 'opportunities', label: 'Internships and more', to: '/dashboard/admin/opportunities', icon: 'rocket_launch' },
      { group: 'What young people see', key: 'learning-resources', label: 'Free lessons', to: '/dashboard/admin/learning-resources', icon: 'play_circle' },
      { group: 'What young people see', key: 'content', label: 'Real stories', to: '/dashboard/admin/content', icon: 'auto_stories' },
      { group: 'Results', key: 'reports', label: 'Reports', to: '/dashboard/admin/reports', icon: 'analytics' },
      { group: 'Results', key: 'activity', label: 'Activity', to: '/dashboard/admin/activity', icon: 'timeline' },
      { group: 'Account', key: 'settings', label: 'Settings', to: '/dashboard/admin/settings', icon: 'settings' },
    ],
  },
}

/** Menu items as [{ label, items }] in menu order. */
export function groupNavItems(navItems) {
  const groups = []
  for (const item of navItems) {
    const label = item.group ?? ''
    const last = groups.at(-1)
    if (last?.label === label) last.items.push(item)
    else groups.push({ label, items: [item] })
  }
  return groups
}

export function getDashboardMeta(role) {
  return DASHBOARD_META[role] ?? null
}

export function getDashboardMetaForUser(user) {
  return getDashboardMeta(user?.role, user?.educationLevel || user?.youth_profile?.education_level)
}
