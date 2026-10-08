import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../services/apiClient'
import {
  describeDaysRemaining,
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
  STATUS_META,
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

/** Only offer filter options that at least one listing actually has, in
 * the canonical order of `labels`. */
function presentOptions(labels, values) {
  const present = new Set(values)
  return Object.entries(labels).filter(([key]) => present.has(key))
}

function FilterSelect({ id, icon, label, allLabel, options, value, onChange }) {
  if (options.length === 0) return null
  const isActive = value !== ALL
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-label-md text-label-md text-on-surface-variant flex items-center gap-2">
        <Icon name={icon} className="text-[18px]" /> {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full appearance-none cursor-pointer rounded-xl border bg-white py-3 pl-4 pr-10 text-body-md transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary ${
            isActive
              ? 'border-primary bg-primary/5 font-semibold text-primary'
              : 'border-outline/40 text-on-surface hover:border-outline'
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

function SectionHeading({ kicker, title, right, children }) {
  return (
    <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-1 font-label-sm text-label-sm uppercase tracking-[0.1em] text-primary">{kicker}</p>
        <h3 className="font-headline-md text-headline-md text-on-background">{title}</h3>
        {children}
      </div>
      {right && <div className="font-label-md text-label-md text-on-surface-variant">{right}</div>}
    </div>
  )
}

function ScholarshipCard({ s }) {
  const status = getStatus(s)
  const closed = status === STATUS.CLOSED
  const meta = STATUS_META[status]
  const next = getNextDeadline(s)
  const days = getDaysRemaining(s)
  const verified = s.verification_status === 'verified' && s.last_verified_at
  const levels = (s.study_levels ?? []).map((l) => STUDY_LEVEL_LABELS[l]).filter(Boolean)
  const eligibilitySummary = s.eligibility?.length ? s.eligibility.join(' ') : s.eligibility_criteria || s.description

  let deadlineText
  if (status === STATUS.UPCOMING) deadlineText = `Opens ${formatShortDate(s.opening_date)}`
  else if (next) deadlineText = formatShortDate(next.date)
  else if (s.is_rolling) deadlineText = 'Rolling — no fixed deadline'
  else deadlineText = 'Not currently published'

  return (
    <article
      className={`flex flex-col rounded-2xl border border-outline-variant/30 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${closed ? 'opacity-70' : ''}`}
    >
      <div className="mb-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {(levels.length ? levels.slice(0, 2) : [s.education_level].filter(Boolean)).map((level) => (
            <span
              key={level}
              className="inline-block bg-tertiary-container text-on-tertiary-container px-3 py-1 rounded-full font-label-sm text-label-sm"
            >
              {level}
            </span>
          ))}
          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label-sm text-label-sm ${meta.className}`}>
            <Icon name={meta.icon} className="text-[14px]" />
            {meta.label}
          </span>
          {s.is_featured && !closed && (
            <span className="inline-flex items-center gap-1 bg-secondary-container text-on-secondary-container px-3 py-1 rounded-full font-label-sm text-label-sm">
              <Icon name="star" className="text-[14px]" filled />
              Featured
            </span>
          )}
        </div>
        <h4 className="font-headline-md text-headline-md text-on-background">
          <Link to={`/scholarships/${s.id}`} className="hover:text-primary">
            {s.title}
          </Link>
        </h4>
        {s.provider && <p className="text-label-md text-on-surface-variant mt-1">{s.provider}</p>}
      </div>
      <div className="space-y-3 mb-6 flex-1">
        <div className="flex items-start gap-3">
          <Icon name="event" className="text-primary text-[20px] mt-0.5" />
          <p className={`leading-tight ${closed ? 'font-semibold text-error' : 'text-on-surface-variant'} text-label-md`}>
            <span className="font-semibold text-on-surface">Deadline{next?.label ? ` (${next.label})` : ''}</span> ·{' '}
            {deadlineText}
            {next && status !== STATUS.UPCOMING && (
              <span
                className={`block mt-1 font-semibold ${
                  closed ? 'text-error' : status === STATUS.CLOSING_SOON ? 'text-[#7a4f00]' : 'text-primary'
                }`}
              >
                {describeDaysRemaining(days)}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-start gap-3">
          <Icon name="payments" className="text-primary text-[20px] mt-0.5" />
          <p className="text-label-md text-on-surface-variant leading-tight">
            {FUNDING_LABELS[s.funding_type] ?? 'Funding not specified'}
            {s.destination && ` · Study in ${DESTINATION_LABELS[s.destination]}`}
          </p>
        </div>
        {eligibilitySummary && (
          <div className="flex items-start gap-3">
            <Icon name="verified" className="text-primary text-[20px] mt-0.5" />
            <p className="text-label-md text-on-surface-variant leading-tight line-clamp-3">{eligibilitySummary}</p>
          </div>
        )}
        {s.career_path?.title && (
          <div className="flex items-start gap-3">
            <Icon name="work" className="text-primary text-[20px] mt-0.5" />
            <p className="text-label-md text-on-surface-variant leading-tight">
              Related career path: {s.career_path.title}
            </p>
          </div>
        )}
        <div className="flex items-start gap-3">
          <Icon name={verified ? 'fact_check' : 'warning'} className={`text-[20px] mt-0.5 ${verified ? 'text-primary' : 'text-[#7a4f00]'}`} />
          <p className={`text-label-md leading-tight ${verified ? 'text-on-surface-variant' : 'text-[#7a4f00]'}`}>
            {verified
              ? `Last verified ${formatShortDate(s.last_verified_at)} on the official website`
              : 'Needs verification — confirm details on the official website'}
          </p>
        </div>
      </div>
      <Link
        to={`/scholarships/${s.id}`}
        className="mb-3 inline-flex items-center justify-center gap-1 font-label-md text-label-md text-primary hover:underline"
      >
        View details <Icon name="arrow_forward" className="text-[18px]" />
      </Link>
      {closed ? (
        <span className="w-full text-center py-3 bg-surface-container text-on-surface-variant rounded-xl font-label-md text-label-md block cursor-not-allowed">
          Applications Closed
        </span>
      ) : s.application_url ? (
        <a
          href={s.application_url}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full text-center py-3 bg-primary text-on-primary rounded-xl font-label-md text-label-md hover:opacity-90 active:scale-95 transition-all"
        >
          Apply Now
        </a>
      ) : (
        <span className="w-full text-center py-3 bg-surface-container text-on-surface-variant rounded-xl font-label-md text-label-md block">
          No application link yet
        </span>
      )}
    </article>
  )
}

function CardGrid({ items }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

  const levelOptions = useMemo(() => presentOptions(STUDY_LEVEL_LABELS, scholarships.flatMap((s) => s.study_levels ?? [])), [scholarships])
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
  const filtering = !!q || [level, location, funding, field, deadline].some((v) => v !== ALL)

  const matches = useMemo(() => {
    return scholarships
      .filter((s) => {
        const matchesSearch =
          !q ||
          [s.title, s.provider, s.description, s.eligibility_criteria, s.destination_detail, ...(s.eligibility ?? [])]
            .filter(Boolean)
            .some((text) => text.toLowerCase().includes(q))
        const matchesLevel = level === ALL || (s.study_levels ?? []).includes(level)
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

  const openCount = scholarships.filter((s) => getStatus(s) !== STATUS.CLOSED).length
  const closingSoonCount = scholarships.filter((s) => getStatus(s) === STATUS.CLOSING_SOON).length

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubscribed(true)
  }

  return (
    <>
      <div className="max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
        {/* Hero Section */}
        <section className="mb-10 overflow-hidden rounded-[1.75rem] bg-primary px-6 py-8 text-on-primary shadow-[0_20px_50px_rgba(31,45,34,0.14)] md:px-10 md:py-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 font-label-sm text-label-sm uppercase tracking-[0.12em] text-tertiary-fixed">Scholarship hub</p>
              <h2 className="max-w-xl font-headline-lg-mobile text-headline-lg-mobile leading-tight md:font-headline-lg md:text-headline-lg">
                Scholarship Opportunities
              </h2>
              <p className="mt-4 max-w-xl text-body-lg text-on-primary/85">
                Discover verified scholarship opportunities and funding options for your education.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:flex sm:items-stretch">
              <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                <p className="font-headline-md text-headline-md">{openCount}</p>
                <p className="font-label-sm text-label-sm text-on-primary/75">Open listings</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                <p className="font-headline-md text-headline-md">{closingSoonCount}</p>
                <p className="font-label-sm text-label-sm text-on-primary/75">Closing soon</p>
              </div>
            </div>
          </div>
        </section>

        {/* Search & Filter Section */}
        <section className="mb-12">
          <div className="space-y-6 rounded-2xl border border-outline-variant/30 bg-white p-5 shadow-sm md:p-6">
            <div className="relative group">
              <Icon
                name="search"
                className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors"
              />
              <input
                className="w-full pl-12 pr-4 py-4 rounded-xl border border-outline/40 focus:ring-2 focus:ring-primary focus:border-primary transition-all text-body-md"
                placeholder="Search for scholarships (e.g. provider, keyword)"
                aria-label="Search for scholarships"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <FilterSelect id="filter-level" icon="school" label="Education Level" allLabel="All levels" options={levelOptions} value={level} onChange={setLevel} />
              <FilterSelect id="filter-location" icon="public" label="Location" allLabel="All locations" options={locationOptions} value={location} onChange={setLocation} />
              <FilterSelect id="filter-funding" icon="payments" label="Funding" allLabel="All funding types" options={fundingOptions} value={funding} onChange={setFunding} />
              <FilterSelect id="filter-field" icon="category" label="Field" allLabel="All fields" options={fieldOptions} value={field} onChange={setField} />
              <FilterSelect id="filter-deadline" icon="event" label="Deadline" allLabel="Any deadline" options={Object.entries(DEADLINE_OPTIONS)} value={deadline} onChange={setDeadline} />
            </div>
            {filtering && (
              <div className="flex items-center justify-between gap-3 border-t border-outline-variant/30 pt-4">
                <p className="font-label-md text-label-md text-on-surface-variant">
                  {matches.length} {matches.length === 1 ? 'result' : 'results'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setLevel(ALL)
                    setLocation(ALL)
                    setFunding(ALL)
                    setField(ALL)
                    setDeadline(ALL)
                  }}
                  className="flex items-center gap-1 font-label-md text-label-md text-primary hover:underline"
                >
                  <Icon name="close" className="text-[18px]" /> Clear filters
                </button>
              </div>
            )}
          </div>
        </section>

        {loading ? (
          <p className="text-on-surface-variant font-label-md text-label-md py-12 text-center">Loading…</p>
        ) : loadError ? (
          <div className="py-12 text-center">
            <p className="text-error font-label-md text-label-md">{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-3 font-label-md text-label-md text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {!filtering && closingSoon.length > 0 && (
              <section className="mb-xl">
                <SectionHeading kicker="Act fast" title="Closing soon" right={`${closingSoon.length} closing within 14 days`} />
                <CardGrid items={closingSoon} />
              </section>
            )}

            {!filtering && featured.length > 0 && (
              <section className="mb-xl">
                <SectionHeading kicker="Featured" title="Featured scholarships" right={`${featured.length} featured`} />
                <CardGrid items={featured} />
              </section>
            )}

            {!filtering && profile.levels.length > 0 && (
              <section className="mb-xl">
                <SectionHeading kicker="For you" title="Scholarships that may match your profile" right={`${profileMatches.length} matches`}>
                  <p className="mt-1 max-w-2xl text-body-md text-on-surface-variant">
                    Based on your education level. This opportunity may match your profile — please review the official
                    eligibility requirements before applying.
                  </p>
                </SectionHeading>
                {profileMatches.length ? (
                  <CardGrid items={profileMatches} />
                ) : (
                  <p className="text-on-surface-variant font-label-md text-label-md py-6 text-center">
                    No open scholarships currently line up with your education level.
                  </p>
                )}
              </section>
            )}

            {/* Results Grid */}
            <section className="mb-xl">
              <SectionHeading kicker="Opportunities" title="Available scholarships" right={`${active.length} matches`} />
              {active.length === 0 ? (
                <p className="text-on-surface-variant font-label-md text-label-md py-12 text-center">
                  {filtering
                    ? 'No open scholarships match your search. Try a different filter.'
                    : 'No scholarships are open right now. Check the closed list below for opportunities that may run again.'}
                </p>
              ) : (
                <CardGrid items={active} />
              )}
            </section>

            {!filtering && active.length > 3 && (
              <section className="mb-xl">
                <SectionHeading kicker="New" title="Recently added" />
                <CardGrid items={recentlyAdded} />
              </section>
            )}

            {closed.length > 0 && (
              <section className="mb-xl">
                <SectionHeading
                  kicker="Archive"
                  title="Expired / closed"
                  right={
                    <button
                      type="button"
                      onClick={() => setShowClosed((v) => !v)}
                      aria-expanded={showClosed}
                      className="px-4 py-2 rounded-full font-label-md text-label-md whitespace-nowrap transition-colors bg-secondary-fixed text-on-secondary-container hover:bg-secondary-container"
                    >
                      {showClosed ? 'Hide' : `Show ${closed.length}`}
                    </button>
                  }
                >
                  <p className="mt-1 text-body-md text-on-surface-variant">
                    Deadlines that have passed. Many scholarships open again each year — use these to plan ahead.
                  </p>
                </SectionHeading>
                {showClosed && <CardGrid items={closed} />}
              </section>
            )}
          </>
        )}

        {/* Newsletter Section */}
        <section className="bg-primary py-12 px-6 rounded-3xl mb-12 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-tertiary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10 text-center max-w-2xl mx-auto text-on-primary">
            <h3 className="font-headline-lg-mobile md:font-headline-lg md:text-headline-lg mb-4">
              Don't Miss Out!
            </h3>
            <p className="text-body-lg mb-8 opacity-90">
              Join 5,000+ Ghanaian students receiving weekly scholarship alerts and career tips directly in their
              inbox.
            </p>
            {subscribed ? (
              <p className="font-label-md text-label-md bg-white/10 rounded-xl py-4 px-6 inline-block">
                Thanks! Your email has been saved for scholarship alerts. Email confirmation will be enabled when the mail service is connected.
              </p>
            ) : (
              <form className="flex flex-col sm:flex-row gap-4" onSubmit={handleSubscribe}>
                <input
                  className="flex-1 px-6 py-4 rounded-xl border-none text-on-background focus:ring-4 focus:ring-tertiary-fixed/30"
                  placeholder="Your email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button
                  type="submit"
                  className="bg-tertiary-fixed text-on-tertiary-fixed px-8 py-4 rounded-xl font-bold hover:scale-105 active:scale-95 transition-all"
                >
                  Subscribe Now
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
