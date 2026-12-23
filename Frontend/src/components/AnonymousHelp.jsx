import { useState } from 'react'
import { apiPostAnonymous } from '../services/apiClient'
import Icon from './ui/Icon'
import { inputClass } from './ui/WorkflowUi'
import { primaryButton } from './ui/buttonStyles'

const TOPICS = [
  ['pregnancy', 'Pregnancy'],
  ['family_pressure', 'Family'],
  ['financial_hardship', 'Money'],
  ['re_enrolment', 'Back to school'],
]

export default function AnonymousHelp() {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [done, setDone] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setNotice('')
    try {
      await apiPostAnonymous('/help-requests/', Object.fromEntries(new FormData(e.target)))
      setDone(true)
    } catch (err) {
      setNotice(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="group rounded-3xl border border-outline-variant/60 bg-[#f1f4ee] p-5">
      <summary className="flex list-none items-center gap-3 text-[18px] font-bold text-[#14231a]">
        <Icon name="visibility_off" className="text-[26px] text-primary" />
        <span className="flex-1">Send without your name</span>
        <Icon name="expand_more" className="text-[26px] text-primary transition-transform group-open:rotate-180" />
      </summary>
      <p className="py-3 text-[16px] text-on-surface-variant">We won’t know who you are, so we can’t reply. Log in if you want an answer.</p>
      {done ? (
        <p role="status" className="text-[16px] font-semibold text-primary">Thank you. We got your message.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-[16px] font-semibold">What is it about?
            <select name="category" className={`${inputClass} mt-1.5 text-[16px] font-normal`}>{TOPICS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          </label>
          <label className="block text-[16px] font-semibold">Your message
            <textarea name="message" required maxLength={10000} rows={4} className={`${inputClass} mt-1.5 text-[16px] font-normal`} />
          </label>
          <button disabled={busy} className={`${primaryButton} w-full`}>{busy ? 'Sending…' : 'Send'}</button>
          {notice && <p role="alert" className="text-error">{notice}</p>}
        </form>
      )}
    </details>
  )
}
