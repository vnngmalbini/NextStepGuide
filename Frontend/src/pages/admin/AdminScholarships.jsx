import { useEffect, useMemo, useState } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import Icon from '../../components/ui/Icon'
import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from '../../services/apiClient'
import { TableSkeleton } from '../../components/ui/Skeleton'
import {
  describeDaysRemaining,
  DESTINATION_LABELS,
  FIELD_LABELS,
  formatShortDate,
  FUNDING_LABELS,
  getDaysRemaining,
  getNextDeadline,
  getStatus,
  STATUS,
  STATUS_META,
  STUDY_LEVEL_LABELS,
} from '../../utils/scholarships'

const inputClass =
  'w-full bg-surface-container border border-outline-variant rounded-lg px-md py-sm font-body-md focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition-all'
const labelClass = 'font-label-lg text-label-lg text-on-surface-variant block'

const todayIso = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in local time

// Multi-value fields are edited as one entry per line; dated entries as
// "Label | YYYY-MM-DD" (or "Label | March-April 2027" for important dates).
const toLines = (list) => (list ?? []).join('\n')
const fromLines = (text) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
const datedToLines = (list) => (list ?? []).map((d) => `${d.label} | ${d.date ?? d.when ?? ''}`).join('\n')
function datedFromLines(text) {
  return fromLines(text).map((line) => {
    const [label, rest = ''] = line.split('|').map((p) => p.trim())
    return /^\d{4}-\d{2}-\d{2}$/.test(rest) ? { label, date: rest } : { label, when: rest }
  })
}

function toForm(s = {}) {
  return {
    title: s.title ?? '',
    provider: s.provider ?? '',
    description: s.description ?? '',
    education_level: s.education_level ?? '',
    study_levels: s.study_levels ?? [],
    fields_of_study: s.fields_of_study ?? [],
    destination: s.destination ?? '',
    destination_detail: s.destination_detail ?? '',
    provider_country: s.provider_country ?? '',
    eligible_nationality: s.eligible_nationality ?? '',
    eligibility: toLines(s.eligibility),
    eligibility_criteria: s.eligibility_criteria ?? '',
    funding_type: s.funding_type ?? 'not_specified',
    benefits: toLines(s.benefits),
    opening_date: s.opening_date ?? '',
    deadline: s.deadline ?? '',
    deadline_note: s.deadline_note ?? '',
    deadline_rounds: datedToLines(s.deadline_rounds),
    is_rolling: !!s.is_rolling,
    important_dates: datedToLines(s.important_dates),
    application_steps: toLines(s.application_steps),
    application_url: s.application_url ?? '',
    official_website: s.official_website ?? '',
    source_name: s.source_name ?? '',
    source_url: s.source_url ?? '',
    verification_status: s.verification_status ?? 'needs_verification',
    last_verified_at: s.last_verified_at ?? '',
    is_featured: !!s.is_featured,
    status_override: s.status_override ?? '',
    needs_review: !!s.needs_review,
    career_path_id: s.career_path?.id ?? '',
  }
}

function toPayload(form) {
  return {
    title: form.title.trim(),
    provider: form.provider.trim() || null,
    description: form.description.trim(),
    education_level: form.education_level.trim() || null,
    study_levels: form.study_levels,
    fields_of_study: form.fields_of_study,
    destination: form.destination,
    destination_detail: form.destination_detail.trim(),
    provider_country: form.provider_country.trim(),
    eligible_nationality: form.eligible_nationality.trim(),
    eligibility: fromLines(form.eligibility),
    eligibility_criteria: form.eligibility_criteria.trim() || null,
    funding_type: form.funding_type,
    benefits: fromLines(form.benefits),
    opening_date: form.opening_date || null,
    deadline: form.deadline || null,
    deadline_note: form.deadline_note.trim(),
    deadline_rounds: datedFromLines(form.deadline_rounds),
    is_rolling: form.is_rolling,
    important_dates: datedFromLines(form.important_dates),
    application_steps: fromLines(form.application_steps),
    application_url: form.application_url.trim(),
    official_website: form.official_website.trim(),
    source_name: form.source_name.trim(),
    source_url: form.source_url.trim() || null,
    verification_status: form.verification_status,
    last_verified_at: form.last_verified_at || null,
    is_featured: form.is_featured,
    status_override: form.status_override,
    needs_review: form.needs_review,
    career_path_id: form.career_path_id || null,
  }
}

function errorMessage(err) {
  if (!(err instanceof ApiError)) return 'Could not save this scholarship. Please try again.'
  if (err.data && typeof err.data === 'object') {
    return Object.entries(err.data)
      .map(([field, msgs]) => `${field.replace(/_/g, ' ')}: ${[].concat(msgs).join(' ')}`)
      .join(' · ')
  }
  return err.message
}

function Field({ id, label, hint, children, className = '' }) {
  return (
    <div className={`space-y-xs ${className}`}>
      <label className={labelClass} htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && <p className="text-caption text-on-surface-variant">{hint}</p>}
    </div>
  )
}

function CheckboxGroup({ legend, options, value, onChange }) {
  return (
    <fieldset className="space-y-xs">
      <legend className={labelClass}>{legend}</legend>
      <div className="flex flex-wrap gap-2 pt-1">
        {Object.entries(options).map(([key, label]) => {
          const checked = value.includes(key)
          return (
            <label
              key={key}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 font-label-md text-label-md transition-colors ${
                checked ? 'bg-primary-container text-on-primary-container' : 'bg-secondary-fixed text-on-secondary-container hover:bg-secondary-container'
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                onChange={() => onChange(checked ? value.filter((v) => v !== key) : [...value, key])}
              />
              {checked && <Icon name="check" className="text-[16px]" />}
              {label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function ScholarshipModal({ scholarship, careerPaths, onClose, onSaved }) {
  const isEdit = !!scholarship
  const [form, setForm] = useState(() => toForm(scholarship ?? {}))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const payload = toPayload(form)
      const saved = isEdit
        ? await apiPatch(`/scholarships/${scholarship.id}/`, payload)
        : await apiPost('/scholarships/', payload)
      onSaved(saved)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-white/80 backdrop-blur-md flex items-center justify-center px-margin-mobile">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scholarship-modal-title"
        className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-md md:p-lg border border-outline-variant/30"
      >
        <div className="flex items-center justify-between mb-md">
          <h3 id="scholarship-modal-title" className="font-headline-sm text-headline-sm text-on-surface">
            {isEdit ? 'Edit Scholarship' : 'Add Scholarship'}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="text-on-surface-variant hover:text-error transition-colors">
            <Icon name="close" />
          </button>
        </div>

        {scholarship?.needs_review && scholarship.review_note && (
          <div className="mb-md p-md rounded-lg bg-[#fff1c2]">
            <p className="font-label-md text-label-md text-[#4d3800]">Flagged for review</p>
            <p className="font-body-md text-body-md text-[#4d3800] whitespace-pre-line">{scholarship.review_note}</p>
          </div>
        )}

        {error && (
          <div role="alert" className="mb-md p-md rounded-lg bg-error-container">
            <p className="font-body-md text-body-md text-on-error-container">{error}</p>
          </div>
        )}

        <p className="mb-md font-body-md text-body-md text-on-surface-variant">
          Only enter facts confirmed on the provider's official website. Leave anything unconfirmed empty and the site will show
          it as "Not currently published" instead of guessing.
        </p>

        <form className="space-y-md" onSubmit={handleSubmit}>
          <Field id="title" label="Title">
            <input id="title" required value={form.title} onChange={set('title')} className={inputClass} placeholder="e.g. MTN Bright Scholarship" />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <Field id="provider" label="Provider">
              <input id="provider" value={form.provider} onChange={set('provider')} className={inputClass} placeholder="e.g. MTN Ghana Foundation" />
            </Field>
            <Field id="provider_country" label="Provider Country">
              <input id="provider_country" value={form.provider_country} onChange={set('provider_country')} className={inputClass} />
            </Field>
          </div>

          <Field id="description" label="Overview">
            <textarea id="description" rows={3} value={form.description} onChange={set('description')} className={`${inputClass} resize-y`} />
          </Field>

          <CheckboxGroup legend="Study Levels" options={STUDY_LEVEL_LABELS} value={form.study_levels} onChange={(v) => setForm((p) => ({ ...p, study_levels: v }))} />
          <CheckboxGroup legend="Fields" options={FIELD_LABELS} value={form.fields_of_study} onChange={(v) => setForm((p) => ({ ...p, fields_of_study: v }))} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <Field id="education_level" label="Level Label (optional)" hint="Short text shown on older views, e.g. Tertiary">
              <input id="education_level" value={form.education_level} onChange={set('education_level')} className={inputClass} />
            </Field>
            <Field id="funding_type" label="Funding">
              <select id="funding_type" value={form.funding_type} onChange={set('funding_type')} className={inputClass}>
                {Object.entries(FUNDING_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </select>
            </Field>
            <Field id="destination" label="Study Location">
              <select id="destination" value={form.destination} onChange={set('destination')} className={inputClass}>
                <option value="">-</option>
                {Object.entries(DESTINATION_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </select>
            </Field>
            <Field id="destination_detail" label="Where Exactly" hint="e.g. University of Cambridge">
              <input id="destination_detail" value={form.destination_detail} onChange={set('destination_detail')} className={inputClass} />
            </Field>
            <Field id="eligible_nationality" label="Eligible Nationality">
              <input id="eligible_nationality" value={form.eligible_nationality} onChange={set('eligible_nationality')} className={inputClass} />
            </Field>
            <Field id="career_path_id" label="Career Path">
              <select id="career_path_id" value={form.career_path_id} onChange={set('career_path_id')} className={inputClass}>
                <option value="">-</option>
                {careerPaths.map((cp) => (
                  <option key={cp.id} value={cp.id}>{cp.title}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field id="eligibility" label="Eligibility Requirements" hint="One requirement per line.">
            <textarea id="eligibility" rows={4} value={form.eligibility} onChange={set('eligibility')} className={`${inputClass} resize-y`} />
          </Field>
          <Field id="eligibility_criteria" label="Eligibility Summary (optional)" hint="Shown only when no requirements are listed above.">
            <textarea id="eligibility_criteria" rows={2} value={form.eligibility_criteria} onChange={set('eligibility_criteria')} className={`${inputClass} resize-y`} />
          </Field>
          <Field id="benefits" label="What It Covers (verified only)" hint="One benefit per line.">
            <textarea id="benefits" rows={3} value={form.benefits} onChange={set('benefits')} className={`${inputClass} resize-y`} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <Field id="opening_date" label="Opening Date">
              <input id="opening_date" type="date" value={form.opening_date} onChange={set('opening_date')} className={inputClass} />
            </Field>
            <Field id="deadline" label="Deadline">
              <input id="deadline" type="date" value={form.deadline} onChange={set('deadline')} className={inputClass} />
            </Field>
          </div>
          <Field id="deadline_note" label="Deadline Note" hint="e.g. 11:00 UTC">
            <input id="deadline_note" value={form.deadline_note} onChange={set('deadline_note')} className={inputClass} />
          </Field>
          <Field id="deadline_rounds" label="Deadline Rounds (optional)" hint="One per line: Label | YYYY-MM-DD">
            <textarea id="deadline_rounds" rows={2} value={form.deadline_rounds} onChange={set('deadline_rounds')} className={`${inputClass} resize-y`} />
          </Field>
          <Field id="important_dates" label="Other Official Dates" hint="One per line: Label | YYYY-MM-DD, or Label | March-April 2027">
            <textarea id="important_dates" rows={3} value={form.important_dates} onChange={set('important_dates')} className={`${inputClass} resize-y`} />
          </Field>
          <label className="flex items-center gap-2 font-body-md text-body-md text-on-surface">
            <input type="checkbox" checked={form.is_rolling} onChange={set('is_rolling')} className="h-4 w-4 accent-primary" />
            Rolling applications (no fixed deadline, officially stated)
          </label>

          <Field id="application_steps" label="Application Steps" hint="One step per line.">
            <textarea id="application_steps" rows={3} value={form.application_steps} onChange={set('application_steps')} className={`${inputClass} resize-y`} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <Field id="application_url" label="Official Application Portal">
              <input id="application_url" type="url" value={form.application_url} onChange={set('application_url')} className={inputClass} placeholder="https://..." />
            </Field>
            <Field id="official_website" label="Official Scholarship Website">
              <input id="official_website" type="url" value={form.official_website} onChange={set('official_website')} className={inputClass} placeholder="https://..." />
            </Field>
            <Field id="source_name" label="Source Name">
              <input id="source_name" value={form.source_name} onChange={set('source_name')} className={inputClass} placeholder="e.g. Chevening (official website)" />
            </Field>
            <Field id="source_url" label="Source URL">
              <input id="source_url" type="url" value={form.source_url} onChange={set('source_url')} className={inputClass} placeholder="https://..." />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm rounded-lg bg-surface-container-low p-md">
            <Field id="verification_status" label="Verification">
              <select id="verification_status" value={form.verification_status} onChange={set('verification_status')} className={inputClass}>
                <option value="needs_verification">Needs verification</option>
                <option value="verified">Verified</option>
              </select>
            </Field>
            <Field id="last_verified_at" label="Last Verified">
              <div className="flex gap-2">
                <input id="last_verified_at" type="date" value={form.last_verified_at} onChange={set('last_verified_at')} className={inputClass} />
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, last_verified_at: todayIso() }))}
                  className="px-md rounded-lg border border-outline-variant text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
                >
                  Today
                </button>
              </div>
            </Field>
            <Field id="status_override" label="Status">
              <select id="status_override" value={form.status_override} onChange={set('status_override')} className={inputClass}>
                <option value="">Automatic (from dates)</option>
                <option value="closed">Closed early (official notice)</option>
              </select>
            </Field>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 font-body-md text-body-md text-on-surface">
                <input type="checkbox" checked={form.is_featured} onChange={set('is_featured')} className="h-4 w-4 accent-primary" />
                Featured
              </label>
              {isEdit && (
                <label className="flex items-center gap-2 font-body-md text-body-md text-on-surface">
                  <input type="checkbox" checked={form.needs_review} onChange={set('needs_review')} className="h-4 w-4 accent-primary" />
                  Flagged for review
                </label>
              )}
            </div>
          </div>

          <div className="pt-sm flex gap-sm">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-primary text-on-primary font-semibold py-sm rounded-lg flex items-center justify-center gap-xs active:scale-95 transition-transform disabled:opacity-70"
            >
              {submitting ? <Icon name="progress_activity" className="animate-spin" /> : <Icon name="check" />}
              {isEdit ? 'Save Changes' : 'Publish'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-lg py-sm rounded-lg border border-outline-variant text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'closed', label: 'Expired / Closed' },
  { key: 'review', label: 'Flagged for Review' },
  { key: 'unverified', label: 'Needs Verification' },
]

export default function AdminScholarships() {
  const [scholarships, setScholarships] = useState([])
  const [careerPaths, setCareerPaths] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [editing, setEditing] = useState(null) // null | 'new' | scholarship
  const [busyId, setBusyId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    apiGet('/scholarships/')
      .then((data) => setScholarships(data.results ?? data))
      .catch(() => setLoadError('Could not load scholarships right now.'))
      .finally(() => setLoading(false))
    apiGet('/career-paths/')
      .then((data) => setCareerPaths(data.results ?? data))
      .catch(() => setCareerPaths([]))
  }, [])

  const upsert = (saved) =>
    setScholarships((prev) => (prev.some((s) => s.id === saved.id) ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev]))

  const patch = async (s, payload) => {
    setBusyId(s.id)
    setActionError('')
    try {
      upsert(await apiPatch(`/scholarships/${s.id}/`, payload))
    } catch (err) {
      setActionError(`${s.title}: ${errorMessage(err)}`)
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this for good? You cannot undo it.')) return
    setBusyId(id)
    setActionError('')
    try {
      await apiDelete(`/scholarships/${id}/`)
      setScholarships((prev) => prev.filter((s) => s.id !== id))
    } catch {
      setActionError('Could not delete this scholarship.')
    } finally {
      setBusyId(null)
      setConfirmDeleteId(null)
    }
  }

  const counts = useMemo(() => {
    const c = { all: scholarships.length, active: 0, closed: 0, review: 0, unverified: 0 }
    scholarships.forEach((s) => {
      if (getStatus(s) === STATUS.CLOSED) c.closed += 1
      else c.active += 1
      if (s.needs_review) c.review += 1
      if (s.verification_status !== 'verified') c.unverified += 1
    })
    return c
  }, [scholarships])

  const filtered = scholarships
    .filter((s) => {
      const status = getStatus(s)
      if (tab === 'active' && status === STATUS.CLOSED) return false
      if (tab === 'closed' && status !== STATUS.CLOSED) return false
      if (tab === 'review' && !s.needs_review) return false
      if (tab === 'unverified' && s.verification_status === 'verified') return false
      const query = search.trim().toLowerCase()
      if (!query) return true
      return (
        s.title.toLowerCase().includes(query) ||
        (s.provider ?? '').toLowerCase().includes(query) ||
        (s.education_level ?? '').toLowerCase().includes(query)
      )
    })
    .sort((a, b) => {
      const time = (s) => getNextDeadline(s)?.date.getTime() ?? Number.MAX_SAFE_INTEGER
      return time(a) - time(b)
    })

  return (
    <>
      <DashboardPageHeader
        title="Scholarships"
        description="Real scholarship listings shown on the Scholarship Hub. Status is calculated from the dates automatically."
        action={
          <button
            onClick={() => setEditing('new')}
            className="bg-primary text-on-primary font-label-md text-label-md px-6 py-3 rounded-full flex items-center gap-2 hover:shadow-lg active:scale-95 transition-all w-fit"
          >
            <Icon name="add" />
            Add Scholarship
          </button>
        }
      />

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm overflow-hidden">
        <div className="p-md border-b border-outline-variant/40 space-y-sm">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter scholarships">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 rounded-full font-label-md text-label-md whitespace-nowrap transition-colors ${
                  tab === t.key
                    ? 'bg-primary-container text-on-primary-container'
                    : 'bg-secondary-fixed text-on-secondary-container hover:bg-secondary-container'
                }`}
              >
                {t.label} ({counts[t.key]})
              </button>
            ))}
          </div>
          <div className="relative max-w-sm">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, provider, or level..."
              aria-label="Search scholarships"
              className="w-full pl-10 pr-4 py-2 bg-surface border border-outline-variant rounded-full text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
            />
          </div>
          {actionError && (
            <p role="alert" className="p-sm rounded-lg bg-error-container font-body-md text-body-md text-on-error-container">
              {actionError}
            </p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-label-md text-label-md">
              <tr>
                <th className="px-6 py-4">Title</th>
                <th className="px-6 py-4">Provider</th>
                <th className="px-6 py-4">Level</th>
                <th className="px-6 py-4">Deadline</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Last Verified</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-on-surface-variant">
                    <TableSkeleton />
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-error">
                    {loadError}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-on-surface-variant">
                    {scholarships.length ? 'No scholarships in this view.' : 'No scholarships yet. Click "Add Scholarship" to publish one.'}
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const status = getStatus(s)
                  const meta = STATUS_META[status]
                  const next = getNextDeadline(s)
                  const busy = busyId === s.id
                  const levels = (s.study_levels ?? []).map((l) => STUDY_LEVEL_LABELS[l]).join(', ')
                  return (
                    <tr key={s.id} className="align-top hover:bg-surface-container transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-label-md text-label-md text-on-surface">{s.title}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {s.is_featured && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-caption">
                              <Icon name="star" className="text-[13px]" filled /> Featured
                            </span>
                          )}
                          {s.needs_review && (
                            <span title={s.review_note} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fff1c2] text-[#4d3800] font-label-sm text-caption">
                              <Icon name="flag" className="text-[13px]" /> Review
                            </span>
                          )}
                          {s.link_status && s.link_status !== 'ok' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-caption">
                              <Icon name="link_off" className="text-[13px]" /> Link {s.link_status}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-on-surface-variant">{s.provider || '-'}</td>
                      <td className="px-6 py-4 text-on-surface-variant">{levels || s.education_level || '-'}</td>
                      <td className={`px-6 py-4 ${status === STATUS.CLOSED ? 'text-error font-semibold' : 'text-on-surface-variant'}`}>
                        {next ? (
                          <>
                            {formatShortDate(next.date)}
                            <span className="block text-caption">{describeDaysRemaining(getDaysRemaining(s))}</span>
                          </>
                        ) : s.is_rolling ? (
                          'Rolling'
                        ) : (
                          'Not published'
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label-sm text-caption ${meta.className}`}>
                          <Icon name={meta.icon} className="text-[14px]" />
                          {meta.label}
                        </span>
                        {s.status_override === 'closed' && <p className="mt-1 text-caption text-on-surface-variant">Closed early</p>}
                      </td>
                      <td className="px-6 py-4">
                        {s.verification_status === 'verified' && s.last_verified_at ? (
                          <span className="text-on-surface-variant">{formatShortDate(s.last_verified_at)}</span>
                        ) : (
                          <span className="font-label-md text-label-md text-[#7a4f00]">Needs verification</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 font-label-md text-label-md">
                          <button onClick={() => setEditing(s)} disabled={busy} className="text-primary hover:opacity-70 transition-opacity disabled:opacity-50">
                            Edit
                          </button>
                          <button
                            onClick={() => patch(s, { verification_status: 'verified', last_verified_at: todayIso(), needs_review: false })}
                            disabled={busy}
                            title="Only after re-checking the official website"
                            className="text-primary hover:opacity-70 transition-opacity disabled:opacity-50"
                          >
                            Mark Verified Today
                          </button>
                          <button
                            onClick={() => patch(s, { status_override: s.status_override === 'closed' ? '' : 'closed' })}
                            disabled={busy}
                            className="text-on-surface-variant hover:opacity-70 transition-opacity disabled:opacity-50"
                          >
                            {s.status_override === 'closed' ? 'Reopen' : 'Close Early'}
                          </button>
                          <button
                            onClick={() => patch(s, { is_featured: !s.is_featured })}
                            disabled={busy}
                            className="text-on-surface-variant hover:opacity-70 transition-opacity disabled:opacity-50"
                          >
                            {s.is_featured ? 'Unfeature' : 'Feature'}
                          </button>
                          {confirmDeleteId === s.id ? (
                            <span className="inline-flex items-center gap-2">
                              <span className="text-on-surface">Delete?</span>
                              <button onClick={() => handleDelete(s.id)} disabled={busy} className="text-error hover:opacity-70 disabled:opacity-50">
                                Yes
                              </button>
                              <button onClick={() => setConfirmDeleteId(null)} className="text-on-surface-variant hover:opacity-70">
                                No
                              </button>
                            </span>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(s.id)}
                              disabled={busy}
                              className="inline-flex items-center gap-1 text-error hover:opacity-70 transition-opacity disabled:opacity-50"
                            >
                              Delete
                              <Icon name="delete" className="text-[18px]" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <ScholarshipModal
          scholarship={editing === 'new' ? null : editing}
          careerPaths={careerPaths}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            upsert(saved)
            setEditing(null)
          }}
        />
      )}
    </>
  )
}
