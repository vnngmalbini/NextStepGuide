import ErrorState from '../components/ui/ErrorState'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import PhotoHero from '../components/ui/PhotoHero'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'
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
  STUDY_LEVEL_LABELS,
} from '../utils/scholarships'

const NOT_PUBLISHED = 'Not currently published. Check the official website.'

// Same card surface as the Scholarship Hub's scholarship cards.
function Block({ icon, title, children }) {
  return (
    <section className="rounded-3xl border border-outline-variant/50 bg-white p-5 md:p-6">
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
      className="mb-3 inline-flex items-center gap-2 text-left text-[15px] font-semibold text-on-surface-variant hover:text-primary"
    >
      All scholarships
    </BackButton>
  )

  if (loading || loadError || !scholarship) {
    return (
      <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
        {backLink}
        {loading ? (
          <DetailSkeleton className="py-8" />
        ) : (
          loadError ? (
            <ErrorState className="my-10" title="We couldn't load this scholarship" message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />
          ) : (
            <p className="py-12 text-center font-label-md text-label-md text-on-surface-variant">Scholarship not found.</p>
          )
        )}
      </div>
    )
  }

  const s = scholarship
  const status = getStatus(s)
  const closed = status === STATUS.CLOSED
  const next = getNextDeadline(s)
  const days = getDaysRemaining(s)
  const levels = (s.study_levels ?? []).map((l) => STUDY_LEVEL_LABELS[l]).filter(Boolean)
  const fields = (s.fields_of_study ?? []).map((f) => FIELD_LABELS[f]).filter(Boolean)
  const timeline = buildTimeline(s)

  const funding = FUNDING_LABELS[s.funding_type]
  const facts = [
    { icon: 'payments', label: 'What it pays', value: /not specified/i.test(funding ?? '') ? '' : funding },
    { icon: 'school', label: 'For', value: levels.join(', ') },
    { icon: 'public', label: 'Where you study', value: [DESTINATION_LABELS[s.destination], s.destination_detail].filter(Boolean).join(' · ') },
    { icon: 'badge', label: 'Who can apply', value: s.eligible_nationality },
    { icon: 'category', label: 'Subjects', value: fields.join(', ') },
    { icon: 'event', label: next?.label ? `Closes (${next.label})` : 'Closes', value: next ? formatDate(next.date) : '' },
    { icon: 'event_available', label: 'Opened', value: s.opening_date ? formatDate(s.opening_date) : '' },
  ].filter((fact) => fact.value)

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      {backLink}

      <PhotoHero photo="step-scholarships" focus="50% 25%" title={s.title} text={s.provider} className="mb-5">
        <p className={`inline-flex w-full items-center gap-2 text-[16px] font-semibold ${closed ? 'text-error' : 'text-[#14231a]'}`}>
          <Icon name="event" className="text-[22px] text-primary" />
          {closed ? 'Closed' : next
            ? `${formatDate(next.date)}${describeDaysRemaining(days) ? ` · ${describeDaysRemaining(days)}` : ''}`
            : s.is_rolling ? 'Open all year' : 'Ask for the closing date'}
        </p>
        {!closed && s.application_url && (
          <a href={s.application_url} target="_blank" rel="noopener noreferrer" className={primaryButton}>Apply <Icon name="open_in_new" className="text-[20px]" /></a>
        )}
        {s.official_website && (
          <a href={s.official_website} target="_blank" rel="noopener noreferrer" className={secondaryButton}>Website <Icon name="language" className="text-[20px] text-primary" /></a>
        )}
      </PhotoHero>
      {closed && <p className="mb-5 rounded-2xl bg-[#fbf1dc] px-5 py-4 text-[16px] text-[#5c3c00]">This one is closed. Check the website to see if it opens again.</p>}

      {/* Key facts: only the ones we know */}
      <dl className="mb-6 rounded-3xl border border-outline-variant/50 bg-white px-5 py-2 shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:grid sm:grid-cols-2 sm:gap-x-8">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-start gap-3 border-b border-outline-variant/40 py-3 last:border-b-0">
            <Icon name={fact.icon} className="mt-0.5 text-[22px] text-primary" />
            <div className="min-w-0">
              <dt className="text-[14px] text-on-surface-variant">{fact.label}</dt>
              <dd className="break-words text-[16px] font-semibold text-[#14231a]">{fact.value}</dd>
            </div>
          </div>
        ))}
      </dl>
      <p className="mb-6 text-[15px] text-on-surface-variant">
        {s.verification_status === 'verified' && s.source_url && s.last_verified_at ? `Checked ${formatDate(s.last_verified_at)}. ` : ''}
        Always confirm on the provider’s website before you apply.
      </p>

      <div className="space-y-6">
        <Block icon="description" title="About">
          <p className="text-body-md text-on-surface">{s.description || NOT_PUBLISHED}</p>
        </Block>

        <Block icon="how_to_reg" title="Who can apply">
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

        <Block icon="payments" title="What it pays for">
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

        <Block icon="event" title="Dates">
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

        <Block icon="format_list_numbered" title="How to apply">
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

        <Block icon="link" title="Links">
          <ul className="space-y-4">
            <li>
              <p className="font-label-sm text-caption uppercase tracking-[0.1em] text-primary">Official Scholarship Website</p>
              {s.official_website ? (
                <a href={s.official_website} target="_blank" rel="noopener noreferrer" className="break-all text-body-md text-primary hover:underline">
                  {s.official_website}
                </a>
              ) : (
                <p className="text-body-md text-on-surface-variant">Not listed</p>
              )}
            </li>
            <li>
              <p className="font-label-sm text-caption uppercase tracking-[0.1em] text-primary">Official Application Portal</p>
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
                <p className="font-label-sm text-caption uppercase tracking-[0.1em] text-primary">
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
