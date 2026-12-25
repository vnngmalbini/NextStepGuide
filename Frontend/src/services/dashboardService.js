/**
 * Dashboard summary API integration point.
 *
 * Every role's summary is composed here from real endpoints and aggregated
 * on the client (same approach the admin summary always used) - none of it
 * is fabricated. Empty arrays/zero counts are the honest result when a
 * youth/counselor/donor genuinely has no activity yet.
 */

import { apiGet } from './apiClient'

const ORDER_STATUS = { pending: 'Waiting', paid: 'Paid', processing: 'Being prepared', completed: 'Done', fulfilled: 'Done', failed: 'Did not go through', cancelled: 'Cancelled' }
const DONATION_STATUS = { success: 'Paid', pending: 'Waiting', failed: 'Did not go through' }
const ROLE_NAMES = { youth: 'young person', counselor: 'counsellor', donor: 'sponsor', admin: 'admin' }

const ago = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`

function timeAgo(dateString) {
  const diffMs = Date.now() - new Date(dateString).getTime()
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return ago(minutes, 'minute')
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return ago(hours, 'hour')
  const days = Math.floor(hours / 24)
  if (days < 7) return ago(days, 'day')
  return ago(Math.floor(days / 7), 'week')
}

function displayName(user) {
  const profile = user.youth_profile || user.counselor_profile || user.donor_profile
  return profile?.full_name || user.email
}

function mergeActivity(...groups) {
  return groups
    .flat()
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 5)
    .map(({ at: _at, ...item }) => item)
}

async function fetchYouthSummary() {
  const [quizRes, formOrdersRes, scholarshipsRes, sessionsRes] = await Promise.all([
    apiGet('/quiz-responses/'),
    apiGet('/form-orders/'),
    apiGet('/scholarships/'),
    apiGet('/counseling-sessions/'),
  ])
  const quizResponses = quizRes.results ?? quizRes
  const formOrders = formOrdersRes.results ?? formOrdersRes
  const scholarships = scholarshipsRes.results ?? scholarshipsRes
  const sessions = sessionsRes.results ?? sessionsRes

  const upcomingSessions = sessions
    .filter((s) => s.status === 'upcoming')
    .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))

  const stats = [
    { label: 'Career quizzes done', value: String(quizRes.count ?? quizResponses.length), icon: 'psychology', tone: 'primary' },
    { label: 'School forms ordered', value: String(formOrdersRes.count ?? formOrders.length), icon: 'assignment', tone: 'secondary' },
    { label: 'Scholarships to look at', value: String(scholarshipsRes.count ?? scholarships.length), icon: 'school', tone: 'tertiary' },
  ]

  const quickActions = [
    { label: 'Look at schools', to: '/institutions', photo: 'step-institutions' },
    { label: 'Talk to a counsellor', to: '/ai-chat', photo: 'step-next' },
    { label: 'Find a scholarship', to: '/scholarships', photo: 'step-scholarships' },
  ]

  const quizActivity = quizResponses.map((q) => ({
    title: 'You did the career quiz',
    detail: `${q.matches?.length ?? 0} job${q.matches?.length === 1 ? '' : 's'} that fit you`,
    time: timeAgo(q.submitted_at),
    icon: 'psychology',
    at: q.submitted_at,
  }))

  const orderActivity = formOrders.map((o) => ({
    title: 'School form order',
    detail: ORDER_STATUS[o.status] ?? o.status,
    time: timeAgo(o.created_at),
    icon: 'assignment_turned_in',
    at: o.created_at,
  }))

  return { stats, quickActions, activity: mergeActivity(quizActivity, orderActivity), upcomingSessions }
}

async function fetchCounselorSummary() {
  const [roster, sessionsRes] = await Promise.all([
    apiGet('/counselor-roster/'),
    apiGet('/counseling-sessions/'),
  ])
  const sessions = sessionsRes.results ?? sessionsRes

  const atRiskCount = roster.filter((r) => ['High', 'Critical'].includes(r.risk_level)).length
  const upcomingSessions = sessions.filter((s) => s.status === 'upcoming').length

  const stats = [
    { label: 'Assigned Youth', value: String(roster.length), icon: 'groups', tone: 'primary' },
    { label: 'At-Risk Cases', value: String(atRiskCount), icon: 'warning', tone: 'error' },
    { label: 'Upcoming Sessions', value: String(upcomingSessions), icon: 'event_available', tone: 'tertiary' },
  ]

  const quickActions = [
    { label: 'View Assigned Youth', to: '/dashboard/counselor/youth', icon: 'groups' },
    { label: 'Schedule a Session', to: '/dashboard/counselor/sessions', icon: 'event_available' },
    { label: 'View Reports', to: '/dashboard/counselor/reports', icon: 'analytics' },
  ]

  const sessionActivity = sessions.map((s) => ({
    title: s.youth_name || 'Session',
    detail: `${s.session_type_display}, ${s.status_display}`,
    time: timeAgo(s.created_at),
    icon: 'event_available',
    at: s.created_at,
  }))

  const riskActivity = roster
    .filter((r) => r.assessed_at)
    .map((r) => ({
      title: r.full_name,
      detail: `Latest risk level: ${r.risk_level}`,
      time: timeAgo(r.assessed_at),
      icon: 'warning',
      at: r.assessed_at,
    }))

  return { stats, quickActions, activity: mergeActivity(sessionActivity, riskActivity), roster }
}

async function fetchDonorSummary() {
  const [donationsRes, sponsorshipsRes] = await Promise.all([
    apiGet('/donations/'),
    apiGet('/sponsorships/'),
  ])
  const donations = donationsRes.results ?? donationsRes
  const sponsorships = sponsorshipsRes.results ?? sponsorshipsRes

  const totalDonated = donations
    .filter((d) => d.status === 'success')
    .reduce((sum, d) => sum + Number(d.amount), 0)
  const supportedProjects = new Map()
  donations.forEach((d) => {
    if (d.project) supportedProjects.set(d.project.id, d.project)
  })

  const stats = [
    { label: 'You have given', value: `₵${totalDonated.toLocaleString()}`, icon: 'volunteer_activism', tone: 'primary' },
    { label: 'Students helped', value: String(sponsorshipsRes.count ?? sponsorships.length), icon: 'groups', tone: 'secondary' },
    { label: 'Projects supported', value: String(supportedProjects.size), icon: 'handshake', tone: 'tertiary' },
  ]

  const quickActions = [
    { label: 'Give money', to: '/donate', photo: 'donations' },
    { label: 'See my impact', to: '/dashboard/donor/impact', photo: 'student-smile' },
    { label: 'Projects I support', to: '/dashboard/donor/projects', photo: 'teacher-class' },
  ]

  const donationActivity = donations.map((d) => ({
    title: d.project?.title || 'Donation',
    detail: `₵${Number(d.amount).toLocaleString()}, ${(DONATION_STATUS[d.status] ?? d.status).toLowerCase()}`,
    time: timeAgo(d.created_at),
    icon: 'volunteer_activism',
    at: d.created_at,
  }))

  const sponsorshipActivity = sponsorships.map((s) => ({
    title: 'You paid for a school form',
    detail: `₵${Number(s.amount).toLocaleString()} paid`,
    time: timeAgo(s.funded_at),
    icon: 'handshake',
    at: s.funded_at,
  }))

  const featuredProject = [...supportedProjects.values()][0] ?? null

  return { stats, quickActions, activity: mergeActivity(donationActivity, sponsorshipActivity), featuredProject }
}

async function fetchAdminSummary() {
  const [usersRes, institutionsRes, helpRequestsRes, sponsorshipsRes] = await Promise.all([
    apiGet('/users/'),
    apiGet('/institutions/'),
    apiGet('/help-requests/'),
    apiGet('/sponsorships/'),
  ])

  const users = usersRes.results ?? usersRes
  const institutions = institutionsRes.results ?? institutionsRes
  const sponsorships = sponsorshipsRes.results ?? sponsorshipsRes

  const stats = [
    { label: 'People on the site', value: String(usersRes.count ?? users.length), icon: 'group', tone: 'primary' },
    { label: 'Schools', value: String(institutionsRes.count ?? institutions.length), icon: 'account_balance', tone: 'secondary' },
    { label: 'Questions asked', value: String(helpRequestsRes.count ?? (helpRequestsRes.results ?? helpRequestsRes).length), icon: 'support_agent', tone: 'tertiary' },
  ]

  const quickActions = [
    { label: 'See all users', to: '/dashboard/admin/users', photo: 'study-friends' },
    { label: 'Update schools', to: '/dashboard/admin/institutions', photo: 'step-institutions' },
    { label: 'Answer questions', to: '/dashboard/admin/expert-desk', photo: 'step-next' },
  ]

  const recentUsers = [...users]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 3)
    .map((u) => ({
      title: displayName(u),
      detail: `New ${ROLE_NAMES[u.role] ?? ''} account`,
      time: timeAgo(u.created_at),
      icon: 'person_add',
      at: u.created_at,
    }))

  const recentInstitutions = [...institutions]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 3)
    .map((i) => ({
      title: i.name,
      detail: 'New school added',
      time: timeAgo(i.created_at),
      icon: 'account_balance',
      at: i.created_at,
    }))

  const recentSponsorships = [...sponsorships]
    .sort((a, b) => new Date(b.funded_at) - new Date(a.funded_at))
    .slice(0, 3)
    .map((s) => ({
      title: s.donor_detail?.full_name || 'Someone',
      detail: `Gave ₵${Number(s.amount).toLocaleString()}`,
      time: timeAgo(s.funded_at),
      icon: 'volunteer_activism',
      at: s.funded_at,
    }))

  return { stats, quickActions, activity: mergeActivity(recentUsers, recentInstitutions, recentSponsorships) }
}

const FETCHERS = {
  youth: fetchYouthSummary,
  counselor: fetchCounselorSummary,
  donor: fetchDonorSummary,
  admin: fetchAdminSummary,
}

export async function fetchDashboardSummary(role) {
  const fetcher = FETCHERS[role]
  if (!fetcher) return { stats: [], quickActions: [], activity: [] }
  return fetcher()
}
