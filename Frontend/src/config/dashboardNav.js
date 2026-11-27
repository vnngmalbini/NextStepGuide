// Pure data - no component imports here. DashboardLayout (sidebar/header)
// reads this directly; dashboardRoutes.jsx pairs these paths with page
// components for App.jsx. Keeping the two separate avoids a circular
// import between the layout and the pages that render it.
export const DASHBOARD_META = {
  youth: {
    label: 'Youth',
    basePath: '/dashboard/youth',
    navItems: [
      { key: 'sponsorships', label: 'School Form Sponsorships', to: '/dashboard/youth/sponsorships', icon: 'volunteer_activism' },
      { key: 'overview', label: 'Overview', to: '/dashboard/youth', icon: 'dashboard', end: true },
      { key: 'career-quiz', label: 'Career Discovery Quiz', to: '/career-quiz', icon: 'psychology' },
      { key: 'career-fields', label: 'Explore Careers', to: '/career-fields', icon: 'work' },
      { key: 'institutions', label: 'Educational Institutions', to: '/institutions', icon: 'account_balance' },
      { key: 'scholarships', label: 'Scholarships', to: '/scholarships', icon: 'school' },
      { key: 'ai-counsellor', label: 'AI Career Counsellor', to: '/ai-chat', icon: 'smart_toy' },
      { key: 'growth-librarian', label: 'Growth Librarian', to: '/growth-librarian', icon: 'auto_stories' },
      {
        key: 'reading-tracker',
        label: 'Reading Tracker',
        to: '/dashboard/youth/reading-tracker',
        icon: 'menu_book',
      },
      {
        key: 'self-development-library',
        label: 'Self Development Library',
        to: '/dashboard/youth/self-development-library',
        icon: 'public',
      },
      { key: 'mentorship', label: 'Mentorship', to: '/dashboard/youth/mentorship', icon: 'diversity_3' },
      { key: 'opportunities', label: 'Opportunities', to: '/dashboard/youth/opportunities', icon: 'explore' },
      { key: 'learning', label: 'Learning Resources', to: '/dashboard/youth/learning', icon: 'auto_stories' },
      { key: 'messages', label: 'Messages', to: '/dashboard/youth/messages', icon: 'chat_bubble' },
      { key: 'real-stories', label: 'Real Stories', to: '/stories', icon: 'auto_stories' },
      { key: 'forms-marketplace', label: 'Forms Marketplace', to: '/forms', icon: 'assignment' },
      { key: 'help-centre', label: 'Help Centre', to: '/help', icon: 'support_agent' },
      { key: 'profile', label: 'Profile', to: '/dashboard/youth/profile', icon: 'person' },
      { key: 'settings', label: 'Settings', to: '/dashboard/youth/settings', icon: 'settings' },
    ],
  },
  counselor: {
    label: 'Counselor',
    basePath: '/dashboard/counselor',
    navItems: [
      { key: 'expert-desk', label: 'Human Expert Desk', to: '/dashboard/counselor/expert-desk', icon: 'support_agent' },
      { key: 'messages', label: 'Messages', to: '/dashboard/counselor/messages', icon: 'chat_bubble' },
      { key: 'overview', label: 'Overview', to: '/dashboard/counselor', icon: 'dashboard', end: true },
      { key: 'youth', label: 'Assigned Youth', to: '/dashboard/counselor/youth', icon: 'groups' },
      { key: 'sessions', label: 'Counseling Sessions', to: '/dashboard/counselor/sessions', icon: 'event_available' },
      { key: 'reports', label: 'Reports', to: '/dashboard/counselor/reports', icon: 'analytics' },
      { key: 'dropout-risk', label: 'Dropout Risk', to: '/dashboard/counselor/dropout-risk', icon: 'health_and_safety' },
      { key: 'profile', label: 'Profile', to: '/dashboard/counselor/profile', icon: 'person' },
      { key: 'settings', label: 'Settings', to: '/dashboard/counselor/settings', icon: 'settings' },
    ],
  },
  donor: {
    label: 'Donor',
    basePath: '/dashboard/donor',
    navItems: [
      { key: 'messages', label: 'Messages', to: '/dashboard/donor/messages', icon: 'chat_bubble' },
      { key: 'sponsorships', label: 'School Form Sponsorships', to: '/dashboard/donor/sponsorships', icon: 'volunteer_activism' },
      { key: 'overview', label: 'Overview', to: '/dashboard/donor', icon: 'dashboard', end: true },
      { key: 'donations', label: 'Donations', to: '/dashboard/donor/donations', icon: 'volunteer_activism' },
      { key: 'impact', label: 'Impact Reports', to: '/dashboard/donor/impact', icon: 'insights' },
      { key: 'projects', label: 'Sponsored Projects', to: '/dashboard/donor/projects', icon: 'handshake' },
      { key: 'profile', label: 'Profile', to: '/dashboard/donor/profile', icon: 'person' },
      { key: 'settings', label: 'Settings', to: '/dashboard/donor/settings', icon: 'settings' },
    ],
  },
  admin: {
    label: 'Admin',
    basePath: '/dashboard/admin',
    navItems: [
      { key: 'activity', label: 'Platform Activity', to: '/dashboard/admin/activity', icon: 'notifications' },
      { key: 'expert-desk', label: 'Human Expert Desk', to: '/dashboard/admin/expert-desk', icon: 'support_agent' },
      { key: 'messages', label: 'Messages', to: '/dashboard/admin/messages', icon: 'chat_bubble' },
      { key: 'sponsorships', label: 'School Form Sponsorships', to: '/dashboard/admin/sponsorships', icon: 'volunteer_activism' },
      { key: 'overview', label: 'Overview', to: '/dashboard/admin', icon: 'dashboard', end: true },
      { key: 'users', label: 'User Management', to: '/dashboard/admin/users', icon: 'manage_accounts' },
      {
        key: 'institutions',
        label: 'Institution Management',
        to: '/dashboard/admin/institutions',
        icon: 'account_balance',
      },
      { key: 'reports', label: 'Reports & Analytics', to: '/dashboard/admin/reports', icon: 'analytics' },
        { key: 'programme-imports', label: 'Programme Imports', to: '/dashboard/admin/programme-imports', icon: 'sync' },
      { key: 'donations', label: 'Donations', to: '/dashboard/admin/donations', icon: 'volunteer_activism' },
      { key: 'scholarships', label: 'Scholarships', to: '/dashboard/admin/scholarships', icon: 'school' },
      { key: 'opportunities', label: 'Opportunities', to: '/dashboard/admin/opportunities', icon: 'explore' },
      { key: 'mentors', label: 'Mentors', to: '/dashboard/admin/mentors', icon: 'diversity_3' },
      {
        key: 'learning-resources',
        label: 'Learning Resources',
        to: '/dashboard/admin/learning-resources',
        icon: 'auto_stories',
      },
      { key: 'forms-marketplace', label: 'Forms Marketplace', to: '/forms', icon: 'assignment' },
      { key: 'content', label: 'Content Management', to: '/dashboard/admin/content', icon: 'edit_note' },
      { key: 'settings', label: 'Settings', to: '/dashboard/admin/settings', icon: 'settings' },
    ],
  },
}

export function getDashboardMeta(role) {
  return DASHBOARD_META[role] ?? null
}

export function getDashboardMetaForUser(user) {
  return getDashboardMeta(user?.role, user?.educationLevel || user?.youth_profile?.education_level)
}
