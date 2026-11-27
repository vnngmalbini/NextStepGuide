import { CLOSING_SOON_DAYS, DESTINATION_LABELS, FIELD_LABELS, FUNDING_LABELS, STUDY_LEVEL_LABELS, getDaysRemaining, getNextDeadline, getStatus, startOfToday, STATUS } from './scholarships.js'

export const LEVEL_GROUPS = [
  { key: 'jhs', label: 'JHS', levels: ['jhs'] },
  { key: 'shs', label: 'SHS', levels: ['shs'] },
  { key: 'tertiary', label: 'Tertiary', levels: ['tvet', 'diploma', 'hnd', 'undergraduate', 'masters', 'phd'] },
  { key: 'unspecified', label: 'Other / unspecified level', levels: [] },
]
const STEM_FIELDS = ['computer_science', 'engineering', 'medicine', 'agriculture']
function matchesField(fields, selected) {
  return selected === 'all' || fields.includes(selected) || fields.includes('any') ||
    (fields.includes('stem') && STEM_FIELDS.includes(selected)) ||
    (selected === 'stem' && fields.some(value => STEM_FIELDS.includes(value)))
}
const normalize = value => String(value ?? '').trim().toLowerCase().replace(/[ -]+/g, '_')
const list = value => Array.isArray(value) ? value.map(normalize) : []
export function levelGroupsOf(s) {
  const levels = list(s.study_levels)
  if (levels.length) {
    const groups = LEVEL_GROUPS.filter(g => g.levels.some(l => levels.includes(l))).map(g => g.key)
    return groups.length ? groups : ['unspecified']
  }
  const text = String(s.education_level ?? '').toLowerCase()
  const groups = []
  // A scholarship for SHS graduates funds tertiary study, not attendance at SHS.
  if (/tertiary|university|undergraduate|bachelor|master|postgraduate|phd|doctorate|diploma|hnd|tvet|shs graduates?/.test(text)) groups.push('tertiary')
  const current = text.replace(/shs graduates?/g, '')
  if (/\bjhs\b|junior high/.test(current)) groups.push('jhs')
  if (/\bshs\b|senior high|secondary school/.test(current)) groups.push('shs')
  return groups.length ? groups : ['unspecified']
}
export function matchesDeadlineFilter(s, filter, today = startOfToday()) {
  if (!filter || filter === 'all') return true
  const next = getNextDeadline(s, today)
  const days = getDaysRemaining(s, today)
  if (!next || days === null || days < 0 || getStatus(s, today) === STATUS.CLOSED) return false
  if (filter === 'closing_soon') return getStatus(s, today) === STATUS.CLOSING_SOON && days <= CLOSING_SOON_DAYS
  const diff = next.date.getFullYear() * 12 + next.date.getMonth() - (today.getFullYear() * 12 + today.getMonth())
  if (filter === 'this_month') return diff === 0
  if (filter === 'next_month') return diff === 1
  return filter === 'later' && diff > 1
}
export function matchesScholarship(s, filters, today = startOfToday()) {
  const { search = '', level = 'all', location = 'all', funding = 'all', field = 'all', deadline = 'all' } = filters
  const fields = list(s.fields_of_study)
  const query = search.trim().toLowerCase()
  const text = [s.title, s.provider, s.description, s.education_level, s.eligibility_criteria, s.destination_detail,
    DESTINATION_LABELS[normalize(s.destination)], FUNDING_LABELS[normalize(s.funding_type)],
    ...list(s.study_levels).map(l => STUDY_LEVEL_LABELS[l]), ...fields.map(f => FIELD_LABELS[f]),
    ...(Array.isArray(s.eligibility) ? s.eligibility : [])].filter(Boolean).join(' ').toLowerCase()
  return (!query || text.includes(query)) &&
    (level === 'all' || levelGroupsOf(s).includes(level)) &&
    (location === 'all' || normalize(s.destination) === location) &&
    (funding === 'all' || normalize(s.funding_type) === funding) &&
    matchesField(fields, field) &&
    matchesDeadlineFilter(s, deadline, today)
}
export function scholarshipOptions(scholarships) {
  const present = (labels, values) => Object.entries(labels).filter(([key]) => new Set(values).has(key))
  const fields = scholarships.flatMap(s => list(s.fields_of_study))
  return {
    locations: present(DESTINATION_LABELS, scholarships.map(s => normalize(s.destination))),
    funding: present(FUNDING_LABELS, scholarships.map(s => normalize(s.funding_type))),
    fields: Object.entries(FIELD_LABELS).filter(([key]) => key !== 'any' && matchesField(fields, key)),
  }
}
