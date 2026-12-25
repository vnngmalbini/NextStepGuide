import { useState } from 'react'
import Modal from '../ui/Modal'
import { apiPatch, apiPost, ApiError } from '../../services/apiClient'
import { adminInput, adminLabel, FormButtons, FormError } from './AdminUi'

/**
 * Add or change one record. `fields` are { name, label, hint, type, options,
 * required, half }. An empty box is saved as "nothing", not as blank text.
 */
export default function RecordForm({ title, path, record, fields, saveLabel, onClose, onSaved }) {
  const [form, setForm] = useState(() => Object.fromEntries(fields.map((f) => [f.name, record?.[f.name] ?? f.initial ?? ''])))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError('')
    const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value || null]))
    try {
      onSaved(record ? await apiPatch(`${path}${record.id}/`, payload) : await apiPost(path, payload))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'That did not save. Check your internet and try again.')
      setSubmitting(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={title} size="md">
      <FormError>{error}</FormError>
      <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
        {fields.map((field) => {
          const id = `record-${field.name}`
          const props = {
            id,
            value: form[field.name],
            onChange: (e) => setForm((prev) => ({ ...prev, [field.name]: e.target.value })),
            required: field.required,
            'aria-describedby': field.hint ? `${id}-hint` : undefined,
            className: adminInput,
          }
          return (
            <div key={field.name} className={field.half ? '' : 'sm:col-span-2'}>
              <label htmlFor={id} className={adminLabel}>{field.label}{!field.required && !field.options && <span className="font-normal text-[#4a5142]"> (if you know it)</span>}</label>
              {field.options ? (
                <select {...props}>
                  {!field.required && <option value="">Choose one</option>}
                  {field.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              ) : field.type === 'textarea' ? <textarea {...props} rows={4} /> : <input {...props} type={field.type ?? 'text'} />}
              {field.hint && <p id={`${id}-hint`} className="mt-1.5 text-[15px] text-[#4a5142]">{field.hint}</p>}
            </div>
          )
        })}
        <div className="sm:col-span-2"><FormButtons submitting={submitting} label={saveLabel ?? (record ? 'Save changes' : 'Add')} onCancel={onClose} /></div>
      </form>
    </Modal>
  )
}
