import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../services/apiClient'
import {
  CLOSING_SOON_DAYS,
  DESTINATION_LABELS,
  FIELD_LABELS,
  formatShortDate,
  FUNDING_LABELS,
  getDaysRemaining,
  getNextDeadline,
  getProfileLevels,
  getStatus,
  mayMatchProfile,
  startOfToday,
  STATUS,
  STUDY_LEVEL_LABELS,
} from '../utils/scholarships'

const ALL = 'all'

const DEADLINE_OPTIONS = {
  closing_soon: 'Closing soon',
  this_month: 'This month',
  next_month: 'Next month',
  later: 'Later',
}

// Most urgent first: closing soon/open by deadline, then upcoming, then
// listings without a published deadline.
const STATUS_ORDER = { closing_soon: 0, open: 1, upcoming: 2, unknown: 3, closed: 4 }

// Colour of the deadline strip across the top of each card, by status.
const STRIP_STYLES = {
  closing_soon: 'bg-[#fdf3e1] text-[#b4441c]',
  open: 'bg-[#eef4e6] text-primary',
  upcoming: 'bg-[#eaf0fb] text-[#1c3668]',
  unknown: 'bg-[#f2f3ee] text-on-surface-variant',
  closed: 'bg-[#f2f3ee] text-on-surface-variant',
}

function byUrgency(a, b) {
  const byStatus = STATUS_ORDER[getStatus(a)] - STATUS_ORDER[getStatus(b)]
  if (byStatus) return byStatus
  const da = getNextDeadline(a)?.date
  const db = getNextDeadline(b)?.date
  if (da && db) return da - db
  if (da) return -1
  if (db) return 1
  return a.title.localeCompare(b.title)
}

function matchesDeadlineFilter(scholarship, filter) {
  if (filter === ALL) return true
  const next = getNextDeadline(scholarship)
  const days = getDaysRemaining(scholarship)
  if (!next || days === null || days < 0) return false
  if (filter === 'closing_soon') return getStatus(scholarship) === STATUS.CLOSING_SOON
  const today = startOfToday()
  const diff =
    next.date.getFullYear() * 12 + next.date.getMonth() - (today.getFullYear() * 12 + today.getMonth())
  if (filter === 'this_month') return diff === 0
  if (filter === 'next_month') return diff === 1
  return diff > 1 // later
}

// The three groups the hub is organised into. Everything after SHS
// (TVET, diploma, HND, degree, master's, PhD) counts as tertiary.
const LEVEL_GROUPS = [
  { key: 'jhs', label: 'JHS', levels: ['jhs'] },
  { key: 'shs', label: 'SHS', levels: ['shs'] },
  { key: 'tertiary', label: 'Tertiary', levels: ['tvet', 'diploma', 'hnd', 'undergraduate', 'masters', 'phd'] },
]

/** Groups a scholarship belongs to. A listing that names no study level
 * falls back to its free-text level, and otherwise counts as tertiary,
 * since every such listing so far is for university study. */
function levelGroupsOf(s) {
  const levels = s.study_levels ?? []
  if (levels.length) return LEVEL_GROUPS.filter((g) => g.levels.some((l) => levels.includes(l))).map((g) => g.key)
  const text = (s.education_level ?? '').toLowerCase()
  if (text.includes('jhs')) return ['jhs']
  if (text.includes('shs')) return ['shs']
  return ['tertiary']
}

/** Only offer filter options that at least one listing actually has, in
 * the canonical order of `labels`. */
function presentOptions(labels, values) {
  const present = new Set(values)
  return Object.entries(labels).filter(([key]) => present.has(key))
}

/** Left/right text for a card's deadline strip, e.g. ["4 days left", "15 Oct 2026"]. */
function deadlineStrip(s, status) {
  const next = getNextDeadline(s)
  const days = getDaysRemaining(s)
  const date = next ? formatShortDate(next.date) : ''
  if (status === STATUS.CLOSED) return ['Closed', date]
  if (status === STATUS.UPCOMING) return ['Opening soon', `Opens ${formatShortDate(s.opening_date)}`]
  if (next) {
    if (days === 0) return ['Closes today', date]
    return [`${days} ${days === 1 ? 'day' : 'days'} left`, date]
  }
  if (s.is_rolling) return ['Rolling deadline', 'No fixed date']
  return ['Deadline not published', '']
}

function FilterSelect({ id, label, allLabel, options, value, onChange }) {
  if (options.length === 0) return null
  const isActive = value !== ALL
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full appearance-none cursor-pointer rounded-xl border bg-white py-2.5 pl-4 pr-10 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary ${
            isActive ? 'border-primary font-semibold text-primary' : 'border-[#dfe2d8] text-on-surface hover:border-outline'
          }`}
        >
          <option value={ALL}>{allLabel}</option>
          {options.map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
        <Icon
          name="expand_more"
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] ${isActive ? 'text-primary' : 'text-outline'}`}
        />
      </div>
    </div>
  )
}

function Pill({ active, onClick, children, ...props }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium transition-colors ${
        active
          ? 'border-[#1a2614] bg-[#1a2614] text-white'
          : 'border-[#dfe2d8] bg-white text-[#1a2614] hover:border-[#1a2614]/40'
      }`}
      {...props}
    >
      {children}
    </button>
  )
}

function SectionHeading({ title, dot = false, right, children }) {
  return (
    <div className="mb-6 border-b border-[#e3e5dc] pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-3 font-headline-md text-[24px] font-semibold leading-tight text-[#1a2614]">
          {dot && <span className="h-2.5 w-2.5 rounded-full bg-[#c4471c]" aria-hidden="true" />}
          {title}
        </h2>
        {right && <div className="text-sm text-on-surface-variant">{right}</div>}
      </div>
      {children}
    </div>
  )
}

function InfoTile({ label, value }) {
  return (
    <div className="rounded-lg bg-[#f4f5f0] px-3 py-2.5">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-[#1a2614]">{value}</p>
    </div>
  )
}

function ScholarshipCard({ s }) {
  const status = getStatus(s)
  const closed = status === STATUS.CLOSED
  const next = getNextDeadline(s)
  const [stripLeft, stripRight] = deadlineStrip(s, status)
  const levels = (s.study_levels ?? []).map((l) => STUDY_LEVEL_LABELS[l]).filter(Boolean)
  const shownLevels = levels.length ? levels.slice(0, 2) : [s.education_level].filter(Boolean)
  const eligibilitySummary = s.eligibility?.length ? s.eligibility.join(' ') : s.eligibility_criteria || s.description

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-[0_1px_2px_rgba(26,38,20,0.04)] transition-shadow duration-300 hover:shadow-[0_12px_32px_rgba(26,38,20,0.08)] ${
        closed ? 'opacity-70' : ''
      }`}
    >
      <div className={`flex items-center justify-between gap-3 px-5 py-3 text-[13px] ${STRIP_STYLES[status]}`}>
        <span className="flex items-center gap-1.5 font-semibold">
          <Icon name={closed ? 'lock' : 'schedule'} className="text-[16px]" />
          {stripLeft}
        </span>
        {stripRight && <span className="text-[#1a2614]/80">{stripRight}</span>}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {shownLevels.map((level) => (
            <span key={level} className="rounded-md bg-primary px-2 py-0.5 text-xs font-semibold text-white">
              {level}
            </span>
          ))}
          {next?.label && (
            <span className="rounded-md bg-[#efefea] px-2 py-0.5 text-xs font-medium text-on-surface-variant">{next.label}</span>
          )}
          {s.is_featured && !closed && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#e3f0d6] px-2 py-0.5 text-xs font-semibold text-[#285000]">
              <Icon name="star" className="text-[13px]" filled />
              Featured
            </span>
          )}
        </div>

        <h3 className="font-headline-md text-[20px] font-semibold leading-snug text-[#1a2614]">
          <Link to={`/scholarships/${s.id}`} className="hover:text-primary">
            {s.title}
          </Link>
        </h3>
        {s.provider && <p className="mt-1 text-sm text-on-surface-variant">{s.provider}</p>}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <InfoTile label="Funding" value={FUNDING_LABELS[s.funding_type] ?? 'Not specified'} />
          <InfoTile label="Study in" value={DESTINATION_LABELS[s.destination] ?? 'Various'} />
        </div>

        <div className="mt-4 flex-1">
          {eligibilitySummary && (
            <>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">Eligibility</p>
              <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[#3a4232]">{eligibilitySummary}</p>
            </>
          )}
          {s.career_path?.title && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-on-surface-variant">
              <Icon name="work" className="text-[15px]" /> Related career: {s.career_path.title}
            </p>
          )}
        </div>

        <p className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-[#1a2614]">
          <Icon name="event" className="text-[17px] text-primary" />
          {next
            ? `Deadline: ${formatShortDate(next.date)}`
            : s.is_rolling
              ? 'Rolling deadline'
              : 'Deadline not published'}
        </p>

        <div className="mt-4 flex gap-2.5">
          <Link
            to={`/scholarships/${s.id}`}
            className="flex flex-1 items-center justify-center rounded-xl border border-[#d5d9cc] px-3 py-2.5 text-sm font-medium text-[#1a2614] transition-colors hover:bg-[#f4f5f0]"
          >
            View details
          </Link>
          {closed ? (
            <span className="flex flex-[1.4] cursor-not-allowed items-center justify-center rounded-xl bg-[#efefea] px-3 py-2.5 text-sm font-semibold text-on-surface-variant">
              Closed
            </span>
          ) : s.application_url ? (
            <a
              href={s.application_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#2d5700] active:scale-[0.98]"
            >
              Apply now <Icon name="arrow_outward" className="text-[16px]" />
            </a>
          ) : (
            <span className="flex flex-[1.4] items-center justify-center rounded-xl bg-[#efefea] px-3 py-2.5 text-sm font-medium text-on-surface-variant">
              No link yet
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

/** One sub-section per level group (JHS, SHS, Tertiary). Groups with no
 * listings show a short note instead of disappearing, so the structure
 * of the page stays the same. */
function GroupedCards({ items, groups, emptyText }) {
  return (
    <div className="space-y-10">
      {groups.map((g) => {
        const groupItems = items.filter((s) => levelGroupsOf(s).includes(g.key))
        return (
          <div key={g.key}>
            <h3 className="mb-4 flex items-center gap-2 font-headline-md text-[18px] font-semibold text-[#1a2614]">
              {g.label}
              <span className="rounded-full bg-[#efefea] px-2.5 py-0.5 text-xs font-medium text-on-surface-variant">
                {groupItems.length}
              </span>
            </h3>
            {groupItems.length ? (
              <CardGrid items={groupItems} />
            ) : (
              <p className="rounded-xl bg-[#f4f5f0] px-4 py-5 text-sm text-on-surface-variant">{emptyText(g.label)}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function CardGrid({ items }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {items.map((s) => (
        <ScholarshipCard key={s.id} s={s} />
      ))}
    </div>
  )
}

export default function ScholarshipHub() {
  const { user } = useAuth()
  const [scholarships, setScholarships] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState(ALL)
  const [location, setLocation] = useState(ALL)
  const [funding, setFunding] = useState(ALL)
  const [field, setField] = useState(ALL)
  const [deadline, setDeadline] = useState(ALL)
  const [showFilters, setShowFilters] = useState(false)
  const [showClosed, setShowClosed] = useState(false)
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    apiGet('/scholarships/')
      .then((data) => {
        if (!cancelled) setScholarships(data.results ?? data)
      })
      .catch(() => {
        if (!cancelled) setLoadError('Could not load scholarships right now. Please try again later.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const locationOptions = useMemo(() => presentOptions(DESTINATION_LABELS, scholarships.map((s) => s.destination)), [scholarships])
  const fundingOptions = useMemo(
    () => presentOptions({ full: 'Fully funded', partial: 'Partially funded', tuition: 'Tuition', stipend: 'Stipend', other: 'Other' }, scholarships.map((s) => s.funding_type)),
    [scholarships],
  )
  const fieldOptions = useMemo(() => {
    const { any: _any, ...specific } = FIELD_LABELS
    return presentOptions(specific, scholarships.flatMap((s) => s.fields_of_study ?? []))
  }, [scholarships])

  const q = search.trim().toLowerCase()
  const extraFilterCount = [location, funding, field, deadline].filter((v) => v !== ALL).length
  const filtering = !!q || level !== ALL || extraFilterCount > 0

  const matches = useMemo(() => {
    return scholarships
      .filter((s) => {
        const matchesSearch =
          !q ||
          [
            s.title,
            s.provider,
            s.description,
            s.eligibility_criteria,
            s.destination_detail,
            DESTINATION_LABELS[s.destination],
            ...(s.fields_of_study ?? []).map((f) => FIELD_LABELS[f]),
            ...(s.eligibility ?? []),
          ]
            .filter(Boolean)
            .some((text) => text.toLowerCase().includes(q))
        const matchesLevel = level === ALL || levelGroupsOf(s).includes(level)
        const matchesLocation = location === ALL || s.destination === location
        const matchesFunding = funding === ALL || s.funding_type === funding
        const fields = s.fields_of_study ?? []
        const matchesField = field === ALL || fields.includes(field) || fields.includes('any')
        return (
          matchesSearch && matchesLevel && matchesLocation && matchesFunding && matchesField && matchesDeadlineFilter(s, deadline)
        )
      })
      .sort(byUrgency)
  }, [scholarships, q, level, location, funding, field, deadline])

  const active = matches.filter((s) => getStatus(s) !== STATUS.CLOSED)
  const closed = matches
    .filter((s) => getStatus(s) === STATUS.CLOSED)
    .sort((a, b) => (getNextDeadline(b)?.date ?? 0) - (getNextDeadline(a)?.date ?? 0))
  const closingSoon = active.filter((s) => getStatus(s) === STATUS.CLOSING_SOON)
  const featured = active.filter((s) => s.is_featured)
  const recentlyAdded = [...active].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 3)
  const profile = { levels: getProfileLevels(user?.educationLevel), fields: [] }
  const profileMatches = active.filter((s) => mayMatchProfile(s, profile))

  const shownGroups = level === ALL ? LEVEL_GROUPS : LEVEL_GROUPS.filter((g) => g.key === level)

  const clearFilters = () => {
    setSearch('')
    setLevel(ALL)
    setLocation(ALL)
    setFunding(ALL)
    setField(ALL)
    setDeadline(ALL)
  }

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubscribed(true)
  }

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-8 md:px-10 md:py-10">
      {/* Header */}
      <header className="mb-7 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">Scholarships</p>
          <h1 className="font-headline-lg text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-[#1a2614] md:text-[40px]">
            Funding that moves you forward
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-on-surface-variant">
            Verified opportunities for every stage of your journey. Each listing is checked against the provider's
            official website.
          </p>
        </div>
        <div className="relative w-full lg:w-[270px] lg:shrink-0">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
          <input
            className="w-full rounded-xl border border-[#dfe2d8] bg-white py-3 pl-11 pr-4 text-sm text-[#1a2614] placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Search by name, country or field"
            aria-label="Search scholarships"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* Level tabs + more filters */}
      <div className="mb-10">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by study level">
          <Pill active={level === ALL} onClick={() => setLevel(ALL)}>
            All
          </Pill>
          {LEVEL_GROUPS.map((g) => (
            <Pill key={g.key} active={level === g.key} onClick={() => setLevel(g.key)}>
              {g.label}
            </Pill>
          ))}
          <Pill active={showFilters || extraFilterCount > 0} onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
            <Icon name="tune" className="text-[18px]" />
            Filters{extraFilterCount > 0 && ` (${extraFilterCount})`}
          </Pill>
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-[#e3e5dc] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <FilterSelect id="filter-location" label="Study in" allLabel="All locations" options={locationOptions} value={location} onChange={setLocation} />
            <FilterSelect id="filter-funding" label="Funding" allLabel="All funding types" options={fundingOptions} value={funding} onChange={setFunding} />
            <FilterSelect id="filter-field" label="Field" allLabel="All fields" options={fieldOptions} value={field} onChange={setField} />
            <FilterSelect id="filter-deadline" label="Deadline" allLabel="Any deadline" options={Object.entries(DEADLINE_OPTIONS)} value={deadline} onChange={setDeadline} />
          </div>
        )}

        {filtering && (
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm text-on-surface-variant">
              {matches.length} {matches.length === 1 ? 'result' : 'results'}
            </p>
            <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              <Icon name="close" className="text-[18px]" /> Clear filters
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-on-surface-variant">Loading…</p>
      ) : loadError ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-error">{loadError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="mt-3 text-sm font-medium text-primary hover:underline">
            Try again
          </button>
        </div>
      ) : (
        <>
          {!filtering && closingSoon.length > 0 && (
            <section className="mb-14">
              <SectionHeading dot title="Closing soon" right={`${closingSoon.length} closing within ${CLOSING_SOON_DAYS} days`} />
              <CardGrid items={closingSoon} />
            </section>
          )}

          {!filtering && featured.length > 0 && (
            <section className="mb-14">
              <SectionHeading title="Featured" right={`${featured.length} featured`} />
              <CardGrid items={featured} />
            </section>
          )}

          {!filtering && profile.levels.length > 0 && (
            <section className="mb-14">
              <SectionHeading title="May match your profile" right={`${profileMatches.length} matches`}>
                <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">
                  Based on your education level. Please review the official eligibility requirements before applying.
                </p>
              </SectionHeading>
              {profileMatches.length ? (
                <CardGrid items={profileMatches} />
              ) : (
                <p className="py-6 text-center text-sm text-on-surface-variant">
                  No open scholarships currently line up with your education level.
                </p>
              )}
            </section>
          )}

          <section className="mb-14">
            <SectionHeading title={filtering ? 'Results' : 'All open scholarships'} right={`${active.length} open`} />
            {active.length === 0 ? (
              <p className="py-12 text-center text-sm text-on-surface-variant">
                {filtering
                  ? 'No open scholarships match your search. Try a different filter.'
                  : 'No scholarships are open right now. Check the closed list below for opportunities that may run again.'}
              </p>
            ) : (
              <GroupedCards
                items={active}
                groups={shownGroups}
                emptyText={(label) => `No open ${label} scholarships right now.`}
              />
            )}
          </section>

          {!filtering && active.length > 3 && (
            <section className="mb-14">
              <SectionHeading title="Recently added" />
              <CardGrid items={recentlyAdded} />
            </section>
          )}

          {closed.length > 0 && (
            <section className="mb-14">
              <SectionHeading
                title="Closed"
                right={
                  <button
                    type="button"
                    onClick={() => setShowClosed((v) => !v)}
                    aria-expanded={showClosed}
                    className="rounded-full border border-[#dfe2d8] bg-white px-4 py-1.5 text-sm font-medium text-[#1a2614] transition-colors hover:border-[#1a2614]/40"
                  >
                    {showClosed ? 'Hide' : `Show ${closed.length}`}
                  </button>
                }
              >
                <p className="mt-2 text-sm text-on-surface-variant">
                  Deadlines that have passed. Many scholarships open again each year, so use these to plan ahead.
                </p>
              </SectionHeading>
              {showClosed && (
                <GroupedCards
                  items={closed}
                  groups={shownGroups.filter((g) => closed.some((s) => levelGroupsOf(s).includes(g.key)))}
                  emptyText={() => ''}
                />
              )}
            </section>
          )}
        </>
      )}

      {/* Alerts signup */}
      <section className="flex flex-col gap-6 rounded-2xl bg-[#1a2614] px-6 py-8 text-white md:flex-row md:items-center md:justify-between md:px-10">
        <div className="max-w-md">
          <h2 className="font-headline-md text-[22px] font-semibold">Never miss a deadline</h2>
          <p className="mt-1.5 text-sm text-white/70">Get weekly scholarship alerts and career tips in your inbox.</p>
        </div>
        {subscribed ? (
          <p className="rounded-xl bg-white/10 px-5 py-3 text-sm">
            Thanks! Your email has been saved. Confirmation emails will start once the mail service is connected.
          </p>
        ) : (
          <form className="flex w-full flex-col gap-2.5 sm:flex-row md:w-auto" onSubmit={handleSubscribe}>
            <input
              className="w-full rounded-xl border-none bg-white px-4 py-3 text-sm text-[#1a2614] focus:outline-none focus:ring-2 focus:ring-primary-fixed md:w-64"
              placeholder="Your email address"
              aria-label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button
              type="submit"
              className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-container"
            >
              Subscribe
            </button>
          </form>
        )}
      </section>
    </div>
  )
}
