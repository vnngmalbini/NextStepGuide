// Scholarship status and display helpers. Status is always derived from the
// listing's official dates against *today*, never stored — mirrors
// Backend/careers/scholarship_status.py (keep the two in step).

export const CLOSING_SOON_DAYS = 14

export const STATUS = {
  OPEN: 'open',
  CLOSING_SOON: 'closing_soon',
  UPCOMING: 'upcoming',
  CLOSED: 'closed',
  UNKNOWN: 'unknown',
}

export const STATUS_META = {
  open: { label: 'Open', icon: 'check_circle', className: 'bg-primary-container text-on-primary-container' },
  closing_soon: { label: 'Closing soon', icon: 'schedule', className: 'bg-[#ffe08a] text-[#4d3800]' },
  upcoming: { label: 'Upcoming', icon: 'event_upcoming', className: 'bg-[#dbe6ff] text-[#1c3668]' },
  closed: { label: 'Closed', icon: 'lock', className: 'bg-error-container text-on-error-container' },
  unknown: { label: 'Check official site', icon: 'help', className: 'bg-surface-container-high text-on-surface-variant' },
}

export const STUDY_LEVEL_LABELS = {
  jhs: 'JHS',
  shs: 'SHS',
  tvet: 'TVET',
  diploma: 'Diploma',
  hnd: 'HND',
  undergraduate: 'Undergraduate',
  masters: "Master's",
  phd: 'PhD',
}

export const FIELD_LABELS = {
  any: 'Any field',
  computer_science: 'Computer Science',
  engineering: 'Engineering',
  medicine: 'Medicine',
  nursing: 'Nursing',
  education: 'Education',
  business: 'Business',
  agriculture: 'Agriculture',
  law: 'Law',
  arts: 'Arts',
  social_sciences: 'Social Sciences',
  stem: 'STEM',
  other: 'Other',
}

export const DESTINATION_LABELS = {
  ghana: 'Ghana',
  africa: 'Africa',
  uk: 'UK',
  usa: 'USA',
  canada: 'Canada',
  europe: 'Europe',
  asia: 'Asia',
  other: 'Other',
}

export const FUNDING_LABELS = {
  full: 'Fully funded',
  partial: 'Partially funded',
  tuition: 'Tuition only',
  stipend: 'Stipend',
  other: 'Other funding',
  not_specified: 'Funding not specified',
}

/** "2026-10-06" → local-midnight Date (avoids the UTC-parse off-by-one). */
export function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  const [y, m, d] = String(value).split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

export function startOfToday() {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return now
}

function daysBetween(from, to) {
  return Math.round((to - from) / 86400000)
}

/** The next deadline still ahead (earliest upcoming round for multi-round
 * listings; the last round once they've all passed), with its round label. */
export function getNextDeadline(scholarship, today = startOfToday()) {
  const rounds = (scholarship.deadline_rounds ?? [])
    .map((r) => ({ label: r.label, date: parseDate(r.date) }))
    .filter((r) => r.date)
    .sort((a, b) => a.date - b.date)
  if (rounds.length) {
    return rounds.find((r) => r.date >= today) ?? rounds[rounds.length - 1]
  }
  const date = parseDate(scholarship.deadline)
  return date ? { label: null, date } : null
}

export function getDaysRemaining(scholarship, today = startOfToday()) {
  const next = getNextDeadline(scholarship, today)
  return next ? daysBetween(today, next.date) : null
}

export function getStatus(scholarship, today = startOfToday()) {
  if (scholarship.status_override === 'closed') return STATUS.CLOSED
  const opening = parseDate(scholarship.opening_date)
  if (opening && opening > today) return STATUS.UPCOMING
  const next = getNextDeadline(scholarship, today)
  if (next) {
    const remaining = daysBetween(today, next.date)
    if (remaining < 0) return STATUS.CLOSED
    return remaining <= CLOSING_SOON_DAYS ? STATUS.CLOSING_SOON : STATUS.OPEN
  }
  return scholarship.is_rolling ? STATUS.OPEN : STATUS.UNKNOWN
}

export function isClosed(scholarship) {
  return getStatus(scholarship) === STATUS.CLOSED
}

/** "16 Nov 2026" — the short style the Scholarship Hub cards already use. */
export function formatShortDate(value) {
  const date = parseDate(value)
  if (!date) return ''
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "16 November 2026" — for detail pages. */
export function formatDate(value) {
  const date = parseDate(value)
  if (!date) return ''
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Plain-language countdown, e.g. "12 days remaining" / "Deadline today". */
export function describeDaysRemaining(days) {
  if (days === null || days === undefined) return ''
  if (days < 0) return 'Deadline passed'
  if (days === 0) return 'Deadline today'
  if (days === 1) return '1 day remaining'
  return `${days} days remaining`
}

// ---------------------------------------------------------------------------
// Profile matching — a hint for discovery, never an eligibility decision.
// ---------------------------------------------------------------------------

/** Study levels a young person at each registered education level may be
 * applying for next. */
const LEVELS_FOR_EDUCATION = {
  jhs: ['jhs', 'shs'],
  shs: ['shs', 'undergraduate', 'diploma', 'hnd', 'tvet'],
  shs_graduate: ['undergraduate', 'diploma', 'hnd', 'tvet'],
  tertiary: ['undergraduate', 'diploma', 'hnd', 'masters', 'phd'],
  dropout_re_entry: ['shs', 'tvet'],
  teen_mother_program: ['shs', 'tvet'],
}

/** Scholarship fields linked to each Career Discovery quiz area. */
export const FIELDS_FOR_TRAIT = {
  TECH: ['computer_science', 'stem', 'engineering'],
  PEOPLE: ['medicine', 'nursing', 'education', 'social_sciences'],
  CREATIVE: ['arts'],
  BUSINESS: ['business'],
  PRACTICAL: ['engineering', 'agriculture', 'stem'],
}

export function getProfileLevels(educationLevel) {
  return LEVELS_FOR_EDUCATION[educationLevel] ?? []
}

export function mayMatchProfile(scholarship, { levels = [], fields = [] }) {
  if (!levels.length) return false
  if (getStatus(scholarship) === STATUS.CLOSED) return false
  const levelMatch = (scholarship.study_levels ?? []).some((l) => levels.includes(l))
  if (!levelMatch) return false
  if (!fields.length) return true
  const scholarshipFields = scholarship.fields_of_study ?? []
  return scholarshipFields.includes('any') || scholarshipFields.some((f) => fields.includes(f))
}
