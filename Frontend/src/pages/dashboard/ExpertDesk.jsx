import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import { adminInput, adminLabel, FormError } from '../../components/admin/AdminUi'
import EmptyState from '../../components/ui/EmptyState'
import Icon from '../../components/ui/Icon'
import Pager from '../../components/ui/Pager'
import { LoadState } from '../../components/ui/WorkflowUi'
import { primaryButton, secondaryButton } from '../../components/ui/buttonStyles'
import { useAuth } from '../../context/AuthContext'
import { useWorkflow } from '../../hooks/useWorkflow'
import { apiPost } from '../../services/apiClient'

// Same keys as SPECIALTIES in Backend/workflows/services.py.
const TOPICS = {
  career: 'Careers and jobs',
  general: 'Anything',
  financial_hardship: 'Money problems',
  family_pressure: 'Family problems',
  pregnancy: 'Pregnancy',
  re_enrolment: 'Going back to school',
}

const when = (iso) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function ExpertDesk() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [specialty, setSpecialty] = useState('career')
  const [available, setAvailable] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const resource = useWorkflow(`/conversations/queue/?page=${page}`)
  const reloadQueue = resource.reload
  const messagesPath = `/dashboard/${user.role}/messages`

  // Tell the server we are still here; it stops sending people once this ends.
  useEffect(() => {
    if (!available) return
    let active = true
    const heartbeat = () => {
      if (document.hidden) return
      apiPost('/conversations/presence/', { specialty, available: true }).catch((e) => { if (active) { setError(e.message); setAvailable(false) } })
    }
    heartbeat()
    const timer = setInterval(heartbeat, 45000)
    return () => {
      active = false
      clearInterval(timer)
      apiPost('/conversations/presence/', { specialty, available: false }).catch(() => {})
    }
  }, [available, specialty])

  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) reloadQueue() }, 30000)
    return () => clearInterval(timer)
  }, [reloadQueue])

  async function claim(id) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await apiPost(`/conversations/${id}/assign/`, {})
      resource.reload()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const header = <DashboardPageHeader title="Questions to answer" description="Young people who are waiting for a real person." action={<Link to={messagesPath} className={secondaryButton}><Icon name="chat_bubble" className="text-[20px]" /> My messages</Link>} />

  // The server only lets approved counsellors answer.
  if (/permission/i.test(resource.error)) {
    return (
      <>
        {header}
        <EmptyState photo="step-next" title="An admin needs to approve you first" text="After that, you can answer questions from young people here.">
          <Link to="/help" className={primaryButton}>Ask for help</Link>
        </EmptyState>
      </>
    )
  }

  const waiting = resource.data?.results ?? []
  return (
    <>
      {header}
      <FormError>{error}</FormError>
      <section className={`mb-8 grid gap-4 rounded-3xl border p-5 sm:p-6 md:grid-cols-[1fr_auto] md:items-end ${available ? 'border-[#b9d79f] bg-[#eef5e6]' : 'border-outline-variant/50 bg-white'}`}>
        <div>
          <p role="status" className="mb-4 flex items-center gap-2.5 text-[18px] font-bold text-[#14231a]">
            <span className={`h-3 w-3 shrink-0 rounded-full ${available ? 'bg-primary' : 'bg-[#868e7b]'}`} />
            {available ? 'You are open for questions. Keep this page open.' : 'You are not taking new questions'}
          </p>
          <label htmlFor="topic" className={adminLabel}>What can you help with?</label>
          <select id="topic" disabled={available} value={specialty} onChange={(e) => setSpecialty(e.target.value)} className={`${adminInput} md:max-w-[360px] disabled:opacity-60`}>
            {Object.entries(TOPICS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <button type="button" className={available ? secondaryButton : primaryButton} onClick={() => { setError(''); setAvailable(!available) }}>{available ? 'Stop for now' : 'I am ready to help'}</button>
      </section>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[24px] font-bold tracking-tight text-[#14231a]">Waiting now</h2>
        <button type="button" className={`${secondaryButton} !px-4`} onClick={resource.reload}><Icon name="refresh" className="text-[20px]" /> Check again</button>
      </div>
      <LoadState {...resource} retry={resource.reload}>
        {waiting.length === 0 ? <EmptyState photo="step-next" title="No one is waiting" text="New questions will show here." /> : (
          <ul className="grid gap-4 md:grid-cols-2">
            {waiting.map((c) => (
              <li key={c.id} className="flex flex-col rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.05)]">
                <h3 className="break-words text-[18px] font-bold text-[#14231a]">{c.subject}</h3>
                <p className="mt-1 text-[16px] text-[#4a5142]">{TOPICS[c.kind] ?? c.kind} · {when(c.created_at)}</p>
                {c.appointment && <p className="mt-3 flex items-start gap-2 rounded-2xl bg-[#fbf1dc] px-4 py-3 text-[16px] text-[#5c3c00]"><Icon name="event" className="text-[22px]" /> Wants to meet {when(c.appointment)}. Write to them to agree.</p>}
                <button type="button" disabled={busy} className={`${primaryButton} mt-auto w-full`} style={{ marginTop: 20 }} onClick={() => claim(c.id)}>Answer this person</button>
              </li>
            ))}
          </ul>
        )}
        <Pager label="More questions" page={page} hasNext={Boolean(resource.data?.next)} onPage={setPage} />
      </LoadState>
    </>
  )
}
