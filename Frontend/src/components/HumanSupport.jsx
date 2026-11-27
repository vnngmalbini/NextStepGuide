import { useWorkflow } from '../hooks/useWorkflow'
import AnonymousHelp from './AnonymousHelp'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiPost } from '../services/apiClient'
import { LoadState, inputClass, buttonClass } from './ui/WorkflowUi'
export default function HumanSupport({ career = false }) {
  const { user } = useAuth()
  const [kind, setKind] = useState(career ? 'career' : 'general'), [body, setBody] = useState(''), [appointment, setAppointment] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [created, setCreated] = useState(null)
  const availability = useWorkflow('/conversations/availability/')
  const refreshAvailability = availability.reload
  useEffect(() => {const timer=setInterval(()=>{if(!document.hidden)refreshAvailability()},30000);return()=>clearInterval(timer)},[refreshAvailability])
  async function submit(e) {
    e.preventDefault(); if(busy) return; setBusy(true); setError('')
    try { setCreated(await apiPost('/conversations/', {kind, subject: career ? 'Career counselling request' : `Help: ${kind.replaceAll('_',' ')}`, body, appointment: appointment ? new Date(appointment).toISOString() : null})) }
    catch(e) { setError(e.message) } finally { setBusy(false) }
  }
  return <section className="mx-auto max-w-3xl p-5 md:p-10 space-y-5">
    <h1 className="text-3xl font-bold">{career ? 'Career Counselling' : 'Help Centre'}</h1>
    <div className="rounded-2xl bg-primary-container p-5"><p className="text-sm font-bold mb-2">Automated welcome</p><p>Welcome. Tell us what you need help with and we will connect you with a human {career ? 'career counsellor' : 'expert'}. The assistant routes requests; your expert provides the guidance.</p></div>
    {!user ? <p><Link className="underline" to="/login">Sign in</Link> to send a request and receive private replies. Avoid sharing sensitive information in public spaces.</p> : created ? <div role="status" className="p-5 rounded-xl border"><p>{created.status === 'assigned' ? 'Your request has been assigned to a human expert.' : 'Your request is pending. We will notify you in Messages when an expert responds. Appointment requests require confirmation.'}</p><Link className="underline" to={`/dashboard/${user.role}/messages?conversation=${created.id}`}>Open conversation</Link></div> : <form onSubmit={submit} className="space-y-4">
    {!career && <label className="block">Issue category<select className={inputClass} value={kind} onChange={e=>setKind(e.target.value)}>{['general','financial_hardship','family_pressure','pregnancy','re_enrolment','career'].map(k=><option key={k} value={k}>{k.replaceAll('_',' ')}</option>)}</select></label>}
    <LoadState {...availability} retry={availability.reload}><p role="status">{availability.data?.[kind] || 0} matching experts available now. Availability is confirmed again when you submit.</p></LoadState><button type="button" className="underline" onClick={availability.reload}>Refresh availability</button>
    <label className="block">How can we help?<textarea required maxLength={10000} className={inputClass} value={body} onChange={e=>setBody(e.target.value)} rows={5}/></label>
    <label className="block">Request an appointment (optional, your local time)<input type="datetime-local" className={inputClass} value={appointment} onChange={e=>setAppointment(e.target.value)}/></label>
    <p className="text-sm">This is a private, tracked request linked to your account. Only you, your assigned expert, and administrators can access it.</p>
    {error && <p role="alert" className="text-error">{error}</p>}<button className={buttonClass} disabled={busy}>{busy ? 'Sending...' : 'Connect with a human expert'}</button>
    </form>}
    {!career && <AnonymousHelp/>}
  </section>
}
