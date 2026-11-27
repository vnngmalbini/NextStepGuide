import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import BackButton from '../components/ui/BackButton'
import { DetailSkeleton } from '../components/ui/Skeleton'
import { ApiError, apiGet } from '../services/apiClient'
import {
  describeDaysRemaining,
  DESTINATION_LABELS,
  FIELD_LABELS,
  formatDate,
  FUNDING_LABELS,
  getDaysRemaining,
  getNextDeadline,
  getStatus,
  parseDate,
  STATUS,
  STATUS_META,
  STUDY_LEVEL_LABELS,
} from '../utils/scholarships'

const NOT_PUBLISHED = 'Not currently published. Check the official website.'

// Same card surface as the Scholarship Hub's scholarship cards.
function Block({ icon, title, children }) {
  return (
    <section className="rounded-2xl border border-outline-variant/30 bg-white p-6">
      <h2 className="mb-4 flex items-center gap-2 font-headline-md text-headline-md text-on-background">
        <Icon name={icon} className="text-primary text-[24px]" />
        {title}
      </h2>
      {children}
    </section>
  )
}

function IconList({ items, icon = 'check_circle' }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <Icon name={icon} className="text-primary text-[20px] mt-0.5" />
          <span className="text-body-md text-on-surface">{item}</span>
        </li>
      ))}
    </ul>
  )
}

/** Official dates in chronological order; approximate periods ("March-April
 * 2027") keep their published order after the dated ones. */
function buildTimeline(s) {
  const entries = []
  if (s.opening_date) entries.push({ label: 'Applications open', date: parseDate(s.opening_date) })
  if (s.deadline_rounds?.length) {
    s.deadline_rounds.forEach((r) => entries.push({ label: `Deadline: ${r.label}`, date: parseDate(r.date), isDeadline: true }))
  } else if (s.deadline) {
    entries.push({ label: 'Application deadline', date: parseDate(s.deadline), isDeadline: true, note: s.deadline_note })
  }
  ;(s.important_dates ?? []).forEach((d) => entries.push({ label: d.label, date: parseDate(d.date), when: d.when }))
  const dated = entries.filter((e) => e.date).sort((a, b) => a.date - b.date)
  return [...dated, ...entries.filter((e) => !e.date)]
}

export default function ScholarshipDetail() {
  const { scholarshipId } = useParams()
  const [scholarship, setScholarship] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    apiGet(`/scholarships/${scholarshipId}/`)
      .then((data) => {
        if (!cancelled) setScholarship(data)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(
          err instanceof ApiError && err.status === 404
            ? 'This scholarship could not be found. It may have been removed.'
            : 'Could not load this scholarship right now. Please try again later.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [scholarshipId, reloadKey])

  const backLink = (
    <BackButton
      to="/scholarships"
      className="mb-6 inline-flex items-center gap-2 font-label-md text-label-md text-primary hover:underline"
    >
      All scholarships
    </BackButton>
  )

  if (loading || loadError || !scholarship) {
    return (
      <div className="max-w-5xl mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
        {backLink}
        {loading ? (
          <DetailSkeleton className="py-8" />
        ) : (
          <div className="py-12 text-center">
            <p className="text-error font-label-md text-label-md">{loadError || 'Scholarship not found.'}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-3 font-label-md text-label-md text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    )
  }

  const s = scholarship
  const status = getStatus(s)
  const meta = STATUS_META[status]
  const closed = status === STATUS.CLOSED
  const next = getNextDeadline(s)
  const days = getDaysRemaining(s)
  const levels = (s.study_levels ?? []).map((l) => STUDY_LEVEL_LABELS[l]).filter(Boolean)
  const fields = (s.fields_of_study ?? []).map((f) => FIELD_LABELS[f]).filter(Boolean)
  const timeline = buildTimeline(s)

  const facts = [
    {
      icon: 'event',
      label: next?.label ? `Deadline (${next.label})` : 'Deadline',
      value: next ? formatDate(next.date) : s.is_rolling ? 'Rolling, no fixed deadline' : 'Not currently published',
      extra: next ? describeDaysRemaining(days) : '',
    },
    { icon: 'event_available', label: 'Opening date', value: s.opening_date ? formatDate(s.opening_date) : 'Not published' },
    { icon: 'school', label: 'Study level', value: levels.join(', ') || 'See official website' },
    {
      icon: 'public',
      label: 'Study destination',
      value: [DESTINATION_LABELS[s.destination], s.destination_detail].filter(Boolean).join(' · ') || 'See official website',
    },
    { icon: 'payments', label: 'Funding', value: FUNDING_LABELS[s.funding_type] ?? 'Not specified' },
    { icon: 'badge', label: 'Eligible nationality', value: s.eligible_nationality || 'See eligibility below' },
    { icon: 'category', label: 'Fields', value: fields.join(', ') || 'See official website' },
    { icon: 'flag', label: 'Provider country', value: s.provider_country || 'Not listed' },
  ]

  return (
    <div className="max-w-5xl mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
      {backLink}

      {/* Header - same treatment as the Scholarship Hub hero */}
      <section className="mb-10 overflow-hidden rounded-[1.75rem] bg-primary px-6 py-8 text-on-primary shadow-[0_20px_50px_rgba(31,45,34,0.14)] md:px-10 md:py-10">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {levels.slice(0, 3).map((level) => (
            <span key={level} className="inline-block bg-tertiary-container text-on-tertiary-container px-3 py-1 rounded-full font-label-sm text-label-sm">
              {level}
            </span>
          ))}
          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label-sm text-label-sm ${meta.className}`}>
            <Icon name={meta.icon} className="text-[14px]" />
            {meta.label}
          </span>
        </div>
        <h1 className="max-w-3xl font-headline-lg-mobile text-headline-lg-mobile leading-tight md:font-headline-lg md:text-headline-lg">
          {s.title}
        </h1>
        {s.provider && <p className="mt-2 text-body-lg text-on-primary/85">{s.provider}</p>}
        <p className="mt-4 flex items-center gap-2 font-label-md text-label-md text-on-primary/85">
          <Icon name="event" className="text-[18px]" />
          {next
            ? `Deadline: ${formatDate(next.date)}${!closed && describeDaysRemaining(days) ? ` (${describeDaysRemaining(days)})` : ''}`
            : s.is_rolling
              ? 'Rolling, no fixed deadline'
              : 'Deadline not currently published'}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {!closed && s.application_url && (
            <a
              href={s.application_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-tertiary-fixed text-on-tertiary-fixed px-8 py-4 rounded-xl font-bold hover:opacity-90 active:scale-95 transition-all"
            >
              Apply Now
              <Icon name="open_in_new" className="text-[18px]" />
            </a>
          )}
          {s.official_website && (
            <a
              href={s.official_website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/50 px-8 py-4 font-label-md text-label-md hover:bg-white/10"
            >
              Official Scholarship Website
              <Icon name="open_in_new" className="text-[18px]" />
            </a>
          )}
        </div>
        {closed && (
          <p className="mt-4 rounded-xl bg-white/10 px-4 py-3 font-label-md text-label-md">
            This deadline has passed, so applications are closed. Check the official website to see if another round is
            planned.
          </p>
        )}
      </section>

      <p className="mb-6 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600">
        {s.verification_status === 'verified' && s.source_url && s.last_verified_at
          ? `Source review recorded: ${formatDate(s.last_verified_at)}. Confirm the current cycle and deadline with the provider.`
          : 'A complete source and review date are not recorded for this listing. Confirm all details with the provider before applying.'}
      </p>
      {/* Key facts */}
      <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-start gap-3 rounded-2xl border border-outline-variant/30 bg-white p-5">
            <Icon name={fact.icon} className="text-primary text-[20px] mt-0.5" />
            <div>
              <p className="font-label-sm text-label-sm uppercase tracking-[0.1em] text-primary">{fact.label}</p>
              <p className="mt-1 text-label-md text-on-surface">{fact.value}</p>
              {fact.extra && (
                <p
                  className={`mt-1 font-label-md text-label-md ${
                    closed ? 'text-error' : status === STATUS.CLOSING_SOON ? 'text-[#7a4f00]' : 'text-primary'
                  }`}
                >
                  {fact.extra}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-6">
        <Block icon="description" title="Overview">
          <p className="text-body-md text-on-surface">{s.description || NOT_PUBLISHED}</p>
        </Block>

        <Block icon="how_to_reg" title="Who Can Apply?">
          {s.eligibility?.length ? (
            <IconList items={s.eligibility} icon="verified" />
          ) : s.eligibility_criteria ? (
            <p className="text-body-md text-on-surface">{s.eligibility_criteria}</p>
          ) : (
            <p className="text-body-md text-on-surface-variant">{NOT_PUBLISHED}</p>
          )}
          <p className="mt-4 text-label-md text-on-surface-variant">
            Always read the full official eligibility requirements before applying.
          </p>
        </Block>

        <Block icon="payments" title="What It Covers">
          {s.benefits?.length ? (
            <IconList items={s.benefits} icon="add_circle" />
          ) : (
            <p className="text-body-md text-on-surface-variant">
              {s.funding_type === 'full'
                ? 'The provider describes this as fully funded but does not itemise the costs covered on its official page. Check the official website for details.'
                : 'Covered costs are not itemised here. Check the official website.'}
            </p>
          )}
        </Block>

        <Block icon="event" title="Important Dates">
          {timeline.length ? (
            <ul className="space-y-3">
              {timeline.map((entry) => (
                <li key={`${entry.label}-${entry.date ?? entry.when}`} className="flex items-start gap-3">
                  <Icon name={entry.isDeadline ? 'event_busy' : 'event'} className="text-primary text-[20px] mt-0.5" />
                  <p className="text-body-md text-on-surface">
                    <span className="font-semibold">{entry.label}</span> · {entry.date ? formatDate(entry.date) : entry.when}
                    {entry.note && <span className="block text-label-md text-on-surface-variant">{entry.note}</span>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-md text-on-surface-variant">{NOT_PUBLISHED}</p>
          )}
          {s.deadline_rounds?.length > 0 && s.deadline_note && (
            <p className="mt-4 text-label-md text-on-surface-variant">{s.deadline_note}</p>
          )}
        </Block>

        <Block icon="format_list_numbered" title="Application Process">
          {s.application_steps?.length ? (
            <ol className="space-y-3">
              {s.application_steps.map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary-container font-label-md text-label-md text-on-primary-container">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 text-body-md text-on-surface">{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-body-md text-on-surface-variant">Follow the application instructions on the official website.</p>
          )}
        </Block>

        <Block icon="link" title="Official Links">
          <ul className="space-y-4">
            <li>
              <p className="font-label-sm text-label-sm uppercase tracking-[0.1em] text-primary">Official Scholarship Website</p>
              {s.official_website ? (
                <a href={s.official_website} target="_blank" rel="noopener noreferrer" className="break-all text-body-md text-primary hover:underline">
                  {s.official_website}
                </a>
              ) : (
                <p className="text-body-md text-on-surface-variant">Not listed</p>
              )}
            </li>
            <li>
              <p className="font-label-sm text-label-sm uppercase tracking-[0.1em] text-primary">Official Application Portal</p>
              {s.application_url ? (
                <a href={s.application_url} target="_blank" rel="noopener noreferrer" className="break-all text-body-md text-primary hover:underline">
                  {s.application_url}
                </a>
              ) : (
                <p className="text-body-md text-on-surface-variant">Not listed. See the official website.</p>
              )}
            </li>
            {s.source_url && (
              <li>
                <p className="font-label-sm text-label-sm uppercase tracking-[0.1em] text-primary">
                  Source{s.source_name ? ` · ${s.source_name}` : ''}
                </p>
                <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="break-all text-body-md text-primary hover:underline">
                  {s.source_url}
                </a>
              </li>
            )}
          </ul>
        </Block>

        <p className="flex items-start gap-3 rounded-2xl bg-surface-container p-5 text-body-md text-on-surface-variant">
          <Icon name="info" className="text-primary text-[20px] mt-0.5" />
          NextStepGuide lists this opportunity to help you discover it; the provider decides who is eligible and who is selected.
          Confirm eligibility and the final deadline on the official website, and never pay anyone who promises a
          guaranteed scholarship.
        </p>
      </div>
    </div>
  )
}
