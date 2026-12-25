import { useEffect, useState } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import AdminList from '../../components/admin/AdminList'
import { AddButton, adminInput, adminLabel, Badge, ConfirmDialog, FormButtons, FormError, RowButton } from '../../components/admin/AdminUi'
import Icon from '../../components/ui/Icon'
import Modal from '../../components/ui/Modal'
import { useAdminList } from '../../hooks/useAdminList'
import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from '../../services/apiClient'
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
  STUDY_LEVEL_LABELS,
} from '../../utils/scholarships'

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
    <div className={className}>
      <label className={adminLabel} htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[15px] text-[#4a5142]">{hint}</p>}
    </div>
  )
}

function CheckboxGroup({ legend, options, value, onChange }) {
  return (
    <fieldset>
      <legend className={adminLabel}>{legend}</legend>
      <div className="flex flex-wrap gap-2 pt-1">
        {Object.entries(options).map(([key, label]) => {
          const checked = value.includes(key)
          return (
            <label
              key={key}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-4 text-[15px] font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${
                checked ? 'border-primary bg-primary text-white' : 'border-outline-variant bg-white text-[#14231a] hover:border-primary'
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
    <Modal open onClose={onClose} title={isEdit ? 'Edit scholarship' : 'Add scholarship'} size="lg">
        {scholarship?.needs_review && scholarship.review_note && (
          <div className="mb-5 rounded-2xl bg-[#fbf1dc] p-4">
            <p className="text-[16px] font-bold text-[#4d3800]">Needs a second look</p>
            <p className="text-[16px] text-[#4d3800] whitespace-pre-line">{scholarship.review_note}</p>
          </div>
        )}

        <p className="mb-5 text-[16px] text-[#4a5142]">Only write what the official website says. Leave a box empty if you are not sure.</p>
        <FormError>{error}</FormError>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <Field id="title" label="Title">
            <input id="title" required value={form.title} onChange={set('title')} className={adminInput} placeholder="e.g. MTN Bright Scholarship" />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="provider" label="Who gives it">
              <input id="provider" value={form.provider} onChange={set('provider')} className={adminInput} placeholder="e.g. MTN Ghana Foundation" />
            </Field>
            <Field id="provider_country" label="Country it comes from">
              <input id="provider_country" value={form.provider_country} onChange={set('provider_country')} className={adminInput} />
            </Field>
          </div>

          <Field id="description" label="About it">
            <textarea id="description" rows={3} value={form.description} onChange={set('description')} className={`${adminInput} resize-y`} />
          </Field>

          <CheckboxGroup legend="For which level?" options={STUDY_LEVEL_LABELS} value={form.study_levels} onChange={(v) => setForm((p) => ({ ...p, study_levels: v }))} />
          <CheckboxGroup legend="For which subjects?" options={FIELD_LABELS} value={form.fields_of_study} onChange={(v) => setForm((p) => ({ ...p, fields_of_study: v }))} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="education_level" label="Short level name" hint="Short text shown on older views, e.g. Tertiary">
              <input id="education_level" value={form.education_level} onChange={set('education_level')} className={adminInput} />
            </Field>
            <Field id="funding_type" label="Funding">
              <select id="funding_type" value={form.funding_type} onChange={set('funding_type')} className={adminInput}>
                {Object.entries(FUNDING_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </select>
            </Field>
            <Field id="destination" label="Where they will study">
              <select id="destination" value={form.destination} onChange={set('destination')} className={adminInput}>
                <option value="">Choose one</option>
                {Object.entries(DESTINATION_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </select>
            </Field>
            <Field id="destination_detail" label="Which school" hint="e.g. University of Cambridge">
              <input id="destination_detail" value={form.destination_detail} onChange={set('destination_detail')} className={adminInput} />
            </Field>
            <Field id="eligible_nationality" label="Who can apply (country)">
              <input id="eligible_nationality" value={form.eligible_nationality} onChange={set('eligible_nationality')} className={adminInput} />
            </Field>
            <Field id="career_path_id" label="Job">
              <select id="career_path_id" value={form.career_path_id} onChange={set('career_path_id')} className={adminInput}>
                <option value="">Choose one</option>
                {careerPaths.map((cp) => (
                  <option key={cp.id} value={cp.id}>{cp.title}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field id="eligibility" label="What a student needs" hint="Write each one on a new line.">
            <textarea id="eligibility" rows={4} value={form.eligibility} onChange={set('eligibility')} className={`${adminInput} resize-y`} />
          </Field>
          <Field id="eligibility_criteria" label="Short version of what a student needs" hint="Only shown when the box above is empty.">
            <textarea id="eligibility_criteria" rows={2} value={form.eligibility_criteria} onChange={set('eligibility_criteria')} className={`${adminInput} resize-y`} />
          </Field>
          <Field id="benefits" label="What it pays for" hint="Write each one on a new line.">
            <textarea id="benefits" rows={3} value={form.benefits} onChange={set('benefits')} className={`${adminInput} resize-y`} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="opening_date" label="Opens on">
              <input id="opening_date" type="date" value={form.opening_date} onChange={set('opening_date')} className={adminInput} />
            </Field>
            <Field id="deadline" label="Last day to apply">
              <input id="deadline" type="date" value={form.deadline} onChange={set('deadline')} className={adminInput} />
            </Field>
          </div>
          <Field id="deadline_note" label="Note about the last day" hint="e.g. 11:00 UTC">
            <input id="deadline_note" value={form.deadline_note} onChange={set('deadline_note')} className={adminInput} />
          </Field>
          <Field id="deadline_rounds" label="More than one last day" hint="One per line: Label | YYYY-MM-DD">
            <textarea id="deadline_rounds" rows={2} value={form.deadline_rounds} onChange={set('deadline_rounds')} className={`${adminInput} resize-y`} />
          </Field>
          <Field id="important_dates" label="Other dates" hint="One per line: Label | YYYY-MM-DD, or Label | March-April 2027">
            <textarea id="important_dates" rows={3} value={form.important_dates} onChange={set('important_dates')} className={`${adminInput} resize-y`} />
          </Field>
          <label className="flex min-h-11 items-center gap-3 text-[16px] text-[#14231a]">
            <input type="checkbox" checked={form.is_rolling} onChange={set('is_rolling')} className="h-5 w-5 shrink-0 accent-primary" />
            Open all the time, no last day
          </label>

          <Field id="application_steps" label="How to apply" hint="Write each step on a new line.">
            <textarea id="application_steps" rows={3} value={form.application_steps} onChange={set('application_steps')} className={`${adminInput} resize-y`} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="application_url" label="Web link to apply">
              <input id="application_url" type="url" value={form.application_url} onChange={set('application_url')} className={adminInput} placeholder="https://..." />
            </Field>
            <Field id="official_website" label="Official website">
              <input id="official_website" type="url" value={form.official_website} onChange={set('official_website')} className={adminInput} placeholder="https://..." />
            </Field>
            <Field id="source_name" label="Where you found it">
              <input id="source_name" value={form.source_name} onChange={set('source_name')} className={adminInput} placeholder="e.g. Chevening (official website)" />
            </Field>
            <Field id="source_url" label="Web link to where you found it">
              <input id="source_url" type="url" value={form.source_url} onChange={set('source_url')} className={adminInput} placeholder="https://..." />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 rounded-3xl bg-[#f6f8f3] p-4 sm:p-5">
            <Field id="verification_status" label="Checked on the official website?">
              <select id="verification_status" value={form.verification_status} onChange={set('verification_status')} className={adminInput}>
                <option value="needs_verification">Not yet</option>
                <option value="verified">Yes</option>
              </select>
            </Field>
            <Field id="last_verified_at" label="Date you checked">
              <div className="flex gap-2">
                <input id="last_verified_at" type="date" value={form.last_verified_at} onChange={set('last_verified_at')} className={adminInput} />
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, last_verified_at: todayIso() }))}
                  className="shrink-0 rounded-xl border border-outline bg-white px-4 text-[16px] font-semibold hover:bg-[#f2f5ec]"
                >
                  Today
                </button>
              </div>
            </Field>
            <Field id="status_override" label="Open or closed">
              <select id="status_override" value={form.status_override} onChange={set('status_override')} className={adminInput}>
                <option value="">Work it out from the dates</option>
                <option value="closed">Closed early</option>
              </select>
            </Field>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex min-h-11 items-center gap-3 text-[16px] text-[#14231a]">
                <input type="checkbox" checked={form.is_featured} onChange={set('is_featured')} className="h-5 w-5 shrink-0 accent-primary" />
                Show it first
              </label>
              {isEdit && (
                <label className="flex min-h-11 items-center gap-3 text-[16px] text-[#14231a]">
                  <input type="checkbox" checked={form.needs_review} onChange={set('needs_review')} className="h-5 w-5 shrink-0 accent-primary" />
                  Needs a second look
                </label>
              )}
            </div>
          </div>

          <FormButtons submitting={submitting} label={isEdit ? 'Save changes' : 'Show this scholarship'} onCancel={onClose} />
        </form>
    </Modal>
  )
}

const isClosed = (s) => getStatus(s) === STATUS.CLOSED
const isChecked = (s) => s.verification_status === 'verified'

const STATUS_BADGE = {
  [STATUS.OPEN]: ['Open', 'good'],
  [STATUS.CLOSING_SOON]: ['Closing soon', 'wait'],
  [STATUS.UPCOMING]: ['Opens soon', 'wait'],
  [STATUS.CLOSED]: ['Closed', 'bad'],
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Not closed', test: (s) => !isClosed(s) },
  { key: 'closed', label: 'Closed', test: isClosed },
  { key: 'review', label: 'Second look', test: (s) => s.needs_review },
  { key: 'unchecked', label: 'Not checked', test: (s) => !isChecked(s) },
]

function lastDay(s) {
  const next = getNextDeadline(s)
  if (!next) return s.is_rolling ? 'Open all the time' : 'Not known yet'
  return <>{formatShortDate(next.date)}<span className="block text-[15px] font-normal text-[#4a5142]">{describeDaysRemaining(getDaysRemaining(s))}</span></>
}

function NameCell({ s }) {
  return (
    <>
      {s.title}
      {s.provider && <span className="block text-[15px] font-normal text-[#4a5142]">{s.provider}</span>}
      {(s.is_featured || s.needs_review || (s.link_status && s.link_status !== 'ok')) && (
        <span className="mt-1.5 flex flex-wrap gap-1.5">
          {s.is_featured && <Badge tone="good" icon="star">Shown first</Badge>}
          {s.needs_review && <Badge tone="wait" icon="flag">Second look</Badge>}
          {s.link_status && s.link_status !== 'ok' && <Badge tone="bad" icon="warning">Link not working</Badge>}
        </span>
      )}
    </>
  )
}

export default function AdminScholarships() {
  const list = useAdminList('/scholarships/')
  const [careerPaths, setCareerPaths] = useState([])
  const [editing, setEditing] = useState(null) // null | 'new' | scholarship
  const [ask, setAsk] = useState(null)

  useEffect(() => {
    apiGet('/career-paths/').then((data) => setCareerPaths(data.results ?? data)).catch(() => {})
  }, [])

  const askChecked = (s) => setAsk({
    title: 'Did you check the official website?',
    text: `Only say yes if you have just looked and everything about “${s.title}” is still right.`,
    action: 'Yes, I checked',
    danger: false,
    onConfirm: async () => list.save(await apiPatch(`/scholarships/${s.id}/`, { verification_status: 'verified', last_verified_at: todayIso(), needs_review: false })),
  })
  const askDelete = (s) => setAsk({
    title: 'Delete this scholarship?',
    text: `“${s.title}” will be gone for good. You cannot undo it.`,
    action: 'Delete',
    onConfirm: async () => { await apiDelete(`/scholarships/${s.id}/`); list.remove(s.id) },
  })

  // Soonest last day first; ones without a date go to the end.
  const time = (s) => getNextDeadline(s)?.date.getTime() ?? Number.MAX_SAFE_INTEGER
  const sorted = { ...list, items: [...list.items].sort((a, b) => time(a) - time(b)) }

  return (
    <>
      <DashboardPageHeader title="Scholarships" description="The scholarships young people can see." action={<AddButton onClick={() => setEditing('new')}>Add scholarship</AddButton>} />
      <AdminList
        list={sorted}
        noun="scholarships"
        emptyText="Add the first scholarship."
        searchLabel="Search by name or who gives it"
        searchText={(s) => [s.title, s.provider, s.education_level].join(' ')}
        filters={FILTERS}
        columns={[
          { label: 'Name', render: (s) => <NameCell s={s} /> },
          { label: 'Level', render: (s) => (s.study_levels ?? []).map((l) => STUDY_LEVEL_LABELS[l]).join(', ') || s.education_level },
          { label: 'Last day', render: lastDay },
          { label: 'Status', render: (s) => { const [label, tone] = STATUS_BADGE[getStatus(s)] ?? ['Not known', 'plain']; return <Badge tone={tone}>{label}</Badge> } },
          { label: 'Checked', render: (s) => (isChecked(s) && s.last_verified_at ? formatShortDate(s.last_verified_at) : <Badge tone="wait">Not yet</Badge>) },
        ]}
        actions={(s) => (
          <>
            <RowButton icon="edit" onClick={() => setEditing(s)} aria-label={`Edit ${s.title}`}>Edit</RowButton>
            <RowButton icon="check_circle" onClick={() => askChecked(s)} aria-label={`I checked ${s.title}`}>I checked</RowButton>
            <RowButton tone="danger" icon="delete" onClick={() => askDelete(s)} aria-label={`Delete ${s.title}`}>Delete</RowButton>
          </>
        )}
      />
      {editing && <ScholarshipModal scholarship={editing === 'new' ? null : editing} careerPaths={careerPaths} onClose={() => setEditing(null)} onSaved={(saved) => { list.save(saved); setEditing(null) }} />}
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </>
  )
}
