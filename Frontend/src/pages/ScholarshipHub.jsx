import EmptyState from '../components/ui/EmptyState'
import PhotoHero, { photoSources } from '../components/ui/PhotoHero'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'
import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LEVEL_GROUPS, levelGroupsOf, matchesScholarship, scholarshipOptions } from '../utils/scholarshipFilters'
import Icon from '../components/ui/Icon'
import { useAuth } from '../context/AuthContext'
import { useApiResource } from '../hooks/useApiResource'
import { CardGridSkeleton } from '../components/ui/Skeleton'
import {
  CLOSING_SOON_DAYS,
  DESTINATION_LABELS,
  formatShortDate,
  FUNDING_LABELS,
  getDaysRemaining,
  getNextDeadline,
  getProfileLevels,
  getStatus,
  mayMatchProfile,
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
  if (s.is_rolling) return ['Open all year', '']
  return ['Ask for the date', '']
}

function FilterSelect({ id, label, allLabel, options, value, onChange }) {
  if (options.length === 0) return null
  const isActive = value !== ALL
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[15px] font-medium text-[#14231a]">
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
      className={`pressable inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium ${
        active
          ? 'border-primary bg-primary text-on-primary'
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

function ScholarshipCard({ s }) {
  const status = getStatus(s)
  const closed = status === STATUS.CLOSED
  const next = getNextDeadline(s)
  const [stripLeft, stripRight] = deadlineStrip(s, status)
  const levels = (s.study_levels ?? []).map((l) => STUDY_LEVEL_LABELS[l]).filter(Boolean)
  const shownLevels = levels.length ? levels.slice(0, 2) : [s.education_level].filter(Boolean)

  return (
    <article className={`photo-zoom flex h-full flex-col overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)] ${closed ? 'grayscale-[0.6]' : ''}`}>
      <div className="relative h-40 overflow-hidden bg-[#dfe6d8]">
        <img {...photoSources(cardPhoto(s))} sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" alt="" loading="lazy" decoding="async" className="h-full w-full max-w-none object-cover object-[50%_30%]" />
        <span className={`absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[15px] font-semibold shadow-sm ${STRIP_STYLES[status]}`}>
          <Icon name={closed ? 'lock' : 'schedule'} className="text-[18px]" />
          {stripLeft}
        </span>
        {s.is_featured && !closed && <span className="glass absolute right-3 top-3 rounded-full px-3 py-1 text-caption font-semibold text-[#14231a]">Featured</span>}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="break-words font-headline-md text-[20px] font-bold leading-snug text-[#14231a]">
          <Link to={`/scholarships/${s.id}`} className="hover:text-primary">{s.title}</Link>
        </h3>
        {s.provider && <p className="mt-1 text-[15px] text-on-surface-variant">{s.provider}</p>}

        <ul className="mb-5 mt-4 space-y-2 text-[16px] text-[#2f3b30]">
          {shownLevels.length > 0 && <li className="flex items-center gap-2.5"><Icon name="school" className="text-[22px] text-primary" />{shownLevels.join(', ')}</li>}
          {FUNDING_LABELS[s.funding_type] && !/not specified/i.test(FUNDING_LABELS[s.funding_type]) && <li className="flex items-center gap-2.5"><Icon name="payments" className="text-[22px] text-primary" />{FUNDING_LABELS[s.funding_type]}</li>}
          <li className="flex items-center gap-2.5"><Icon name="location_on" className="text-[22px] text-primary" />{DESTINATION_LABELS[s.destination] ?? 'Various places'}</li>
          {stripRight && <li className="flex items-center gap-2.5"><Icon name="event" className="text-[22px] text-primary" />{next?.label ? `${next.label}: ` : ''}{stripRight}</li>}
        </ul>

        <div className="mt-auto flex flex-wrap gap-2.5">
          {!closed && s.application_url && (
            <a href={s.application_url} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${s.title}`} className={`${primaryButton} flex-1`}>
              Apply <Icon name="open_in_new" className="text-[20px]" />
            </a>
          )}
          <Link to={`/scholarships/${s.id}`} aria-label={`See more about ${s.title}`} className={`${secondaryButton} flex-1`}>See more</Link>
        </div>
        <p className="mt-3 text-caption text-on-surface-variant">
          {s.verification_status === 'verified' && s.source_url && s.last_verified_at ? `Checked ${formatShortDate(s.last_verified_at)}` : 'Ask the provider to confirm.'}
        </p>
      </div>
    </article>
  )
}

// Pictures of students at each stage, varied so a list isn't one repeated photo.
const LEVEL_PHOTOS = {
  young: ['step-discover', 'students-robotics', 'pupils-laptop'],
  older: ['step-institutions', 'lab-students', 'computer-class', 'women-laptop', 'student-laptop', 'step-scholarships'],
}
function cardPhoto(s) {
  const groups = levelGroupsOf(s)
  const list = groups.length && groups.every((group) => /jhs|shs/i.test(group)) ? LEVEL_PHOTOS.young : LEVEL_PHOTOS.older
  return list[[...(s.title ?? '')].reduce((n, c) => n + c.charCodeAt(0), 0) % list.length]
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
  const { data, loading, error: loadError, reload } = useApiResource('/scholarships/')
  const scholarships = useMemo(() => data?.results ?? data ?? [], [data])
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') || ''
  const level = searchParams.get('level') || ALL
  const location = searchParams.get('location') || ALL
  const funding = searchParams.get('funding') || ALL
  const field = searchParams.get('field') || ALL
  const deadline = searchParams.get('deadline') || ALL
  const updateFilter = (key, value) => setSearchParams(previous => {
    const next = new URLSearchParams(previous)
    if (!value || value === ALL) next.delete(key)
    else next.set(key, value)
    return next
  }, { replace: key === 'search' })
  const [draft, setDraft] = useState({ source: search, value: search })
  if (draft.source !== search) setDraft({ source: search, value: search })
  const searchInput = draft.source === search ? draft.value : search
  useEffect(() => {
    if (searchInput === search) return
    const timer = setTimeout(() => {
      setSearchParams(previous => {
        const next = new URLSearchParams(previous)
        const value = searchInput.trim()
        if (value) next.set('search', value)
        else next.delete('search')
        return next
      }, { replace: true })
    }, 250)
    return () => clearTimeout(timer)
  }, [search, searchInput, setSearchParams])
  const setLevel = value => updateFilter('level', value)
  const setLocation = value => updateFilter('location', value)
  const setFunding = value => updateFilter('funding', value)
  const setField = value => updateFilter('field', value)
  const setDeadline = value => updateFilter('deadline', value)
  const [showFilters, setShowFilters] = useState(false)
  const [showClosed, setShowClosed] = useState(false)

  const options = useMemo(() => scholarshipOptions(scholarships), [scholarships])
  const locationOptions = options.locations
  const fundingOptions = options.funding
  const fieldOptions = options.fields

  const q = search.trim().toLowerCase()
  const extraFilterCount = [location, funding, field, deadline].filter((v) => v !== ALL).length
  const filtering = !!q || level !== ALL || extraFilterCount > 0

  const matches = useMemo(() => scholarships.filter(s => matchesScholarship(s, {
    search, level, location, funding, field, deadline,
  })).sort(byUrgency), [scholarships, search, level, location, funding, field, deadline])

  const active = matches.filter((s) => getStatus(s) !== STATUS.CLOSED)
  const closed = matches
    .filter((s) => getStatus(s) === STATUS.CLOSED)
    .sort((a, b) => (getNextDeadline(b)?.date ?? 0) - (getNextDeadline(a)?.date ?? 0))
  const closingSoon = active.filter((s) => getStatus(s) === STATUS.CLOSING_SOON)
  // Already shown at the top, so not repeated in the list below.
  const laterOnes = active.filter((s) => getStatus(s) !== STATUS.CLOSING_SOON)
  const featured = active.filter((s) => s.is_featured)
  const profile = { levels: getProfileLevels(user?.educationLevel), fields: [] }
  const profileMatches = active.filter((s) => mayMatchProfile(s, profile))

  const shownGroups = level === ALL ? LEVEL_GROUPS : LEVEL_GROUPS.filter((g) => g.key === level)

  const clearFilters = () => {
    setDraft({ source: search, value: '' })
    setSearchParams(previous => {
      const next = new URLSearchParams(previous)
      for (const key of ['search', 'level', 'location', 'funding', 'field', 'deadline']) next.delete(key)
      return next
    })
  }

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="step-scholarships" focus="70% 25%" title="Find money for school" text="Always check the date on the provider’s website before you apply." className="mb-6" />

      {/* Level tabs + more filters */}
      <div className="mb-10">
        {/* Search sits with the filters it works alongside: on its own row
            on phones, to the right of the level pills on wide screens. */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="relative w-full lg:order-2 lg:w-[320px] lg:shrink-0">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
          <input
            className="w-full rounded-full border border-[#dfe2d8] bg-white py-3 pl-11 pr-4 text-[16px] text-[#1a2614] placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Search scholarships"
            aria-label="Search scholarships"
            type="search"
            value={searchInput}
            onChange={(e) => setDraft({ source: search, value: e.target.value })}
          />
        </div>
        <div className="chip-row lg:order-1" role="group" aria-label="Filter by study level">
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
            <p role="status" aria-live="polite" className="text-sm text-on-surface-variant">
              {matches.length} {matches.length === 1 ? 'result' : 'results'}
            </p>
            <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              <Icon name="close" className="text-[18px]" /> Clear filters
            </button>
          </div>
        )}
      </div>

      {loading && scholarships.length === 0 ? (
        <CardGridSkeleton count={6} variant="scholarship" className="gap-5" />
      ) : loadError && scholarships.length === 0 ? (
        <ErrorState title="We couldn't load the scholarships" message={loadError} onRetry={reload} />
      ) : (
        <>
          {loadError && (
            <ErrorNotice className="mb-6" message={`${loadError} Showing the last available scholarships.`} onRetry={reload} />
          )}
          {!filtering && closingSoon.length > 0 && (
            <section className="mb-14">
              <SectionHeading dot title="Closing soon" right={`Next ${CLOSING_SOON_DAYS} days`} />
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
              <SectionHeading title="For your level" right={`${profileMatches.length} matches`}>
                <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">
                  Check that you qualify before you apply.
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

          {filtering && <section className="mb-14" aria-label="Filtered scholarships">
            <SectionHeading title="What we found" right={`${matches.length} results`}><p className="mt-2 text-sm text-on-surface-variant">Closed ones often open again next year.</p></SectionHeading>
            {matches.length ? <CardGrid items={matches} /> : <EmptyState photo="step-discover" title="Nothing found" text="Try fewer choices or another word."><button type="button" onClick={clearFilters} className={secondaryButton}>Clear and see all</button></EmptyState>}
          </section>}
          {!filtering && (laterOnes.length > 0 || active.length === 0) && <section className="mb-14">
            <SectionHeading title={closingSoon.length ? 'More scholarships' : 'All open scholarships'} right={`${laterOnes.length} open`} />
            {active.length === 0 ? (
              <p className="py-12 text-center text-sm text-on-surface-variant">
                {filtering
                  ? 'No open scholarships match your search. Try a different filter.'
                  : 'No scholarships are open right now. Check the closed list below for opportunities that may run again.'}
              </p>
            ) : (
              <GroupedCards
                items={laterOnes}
                groups={shownGroups.filter((g) => laterOnes.some((s) => levelGroupsOf(s).includes(g.key)))}
                emptyText={(label) => `No open ${label} scholarships right now.`}
              />
            )}
          </section>}

          {!filtering && closed.length > 0 && (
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
                  Many open again next year.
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

    </div>
  )
}
