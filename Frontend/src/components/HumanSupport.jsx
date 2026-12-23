import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWorkflow } from '../hooks/useWorkflow'
import { useAuth } from '../context/AuthContext'
import { apiPost } from '../services/apiClient'
import AnonymousHelp from './AnonymousHelp'
import Icon from './ui/Icon'
import PhotoHero from './ui/PhotoHero'
import { LoadState, inputClass } from './ui/WorkflowUi'
import { primaryButton, secondaryButton } from './ui/buttonStyles'

const TOPICS = [
  { key: 'general', label: 'A question', icon: 'help' },
  { key: 'financial_hardship', label: 'Money', icon: 'payments' },
  { key: 'family_pressure', label: 'Family', icon: 'groups' },
  { key: 'pregnancy', label: 'Pregnancy', icon: 'favorite' },
  { key: 're_enrolment', label: 'Back to school', icon: 'school' },
  { key: 'career', label: 'My career', icon: 'work' },
]

/** Who is online. Only shown when signed in, because the server needs an account. */
function OnlineNow({ kind }) {
  const availability = useWorkflow('/conversations/availability/')
  const { reload } = availability
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) reload()
    }, 30000)
    return () => clearInterval(timer)
  }, [reload])
  const available = availability.data?.[kind] || 0
  return (
    <LoadState {...availability} retry={reload}>
      <p role="status" className="flex items-center gap-2 text-[16px] text-on-surface-variant">
        <span className={`h-3 w-3 rounded-full ${available ? 'bg-[#4d821d]' : 'bg-outline'}`} aria-hidden="true" />
        {available ? `${available} ${available === 1 ? 'person is' : 'people are'} online now` : 'No one is online now. You can still send.'}
      </p>
    </LoadState>
  )
}

export default function HumanSupport({ career = false }) {
  const { user } = useAuth()
  const [kind, setKind] = useState(career ? 'career' : 'general')
  const [body, setBody] = useState('')
  const [appointment, setAppointment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      setCreated(
        await apiPost('/conversations/', {
          kind,
          subject: career ? 'Career counselling request' : `Help: ${kind.replaceAll('_', ' ')}`,
          body,
          appointment: appointment ? new Date(appointment).toISOString() : null,
        }),
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero
        photo={career ? 'step-next' : 'guidance-counsellor'}
        focus={career ? '30% 30%' : '45% 35%'}
        title={career ? 'Talk about your career' : 'We are here to help'}
        text="Send a message. A real person will answer you in private."
      >
        {!user && (
          <>
            <Link to="/login" className={primaryButton}>Log in to send</Link>
            <Link to="/signup" className={secondaryButton}>Create account</Link>
          </>
        )}
      </PhotoHero>

      <div className="mx-auto mt-6 max-w-3xl space-y-5">
        {created ? (
          <div role="status" className="rounded-3xl border border-[#cfe2bd] bg-[#eef5e6] p-6">
            <Icon name="check_circle" className="text-[36px] text-primary" />
            <h2 className="mt-2 text-[22px] font-bold text-[#14231a]">We got your message</h2>
            <p className="mb-4 mt-1 text-[16px] text-[#2f3b30]">
              {created.status === 'assigned' ? 'Someone is ready to help you.' : 'We will tell you in Messages when someone answers. A meeting time must be confirmed first.'}
            </p>
            <Link className={primaryButton} to={`/dashboard/${user.role}/messages?conversation=${created.id}`}>Open messages</Link>
          </div>
        ) : user && (
          <form onSubmit={submit} className="space-y-5 rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.06)] md:p-8">
            {!career && (
              <fieldset>
                <legend className="mb-3 text-[18px] font-bold text-[#14231a]">What is it about?</legend>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {TOPICS.map((topic) => (
                    <label key={topic.key} className="pressable flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#868e7b] bg-white p-3 text-center text-[16px] font-semibold text-[#14231a] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary has-[:checked]:border-primary has-[:checked]:bg-[#eef5e6] has-[:checked]:text-primary">
                      <input type="radio" name="kind" value={topic.key} checked={kind === topic.key} onChange={() => setKind(topic.key)} className="sr-only" />
                      <Icon name={topic.icon} className="text-[28px] text-primary" />
                      {topic.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <OnlineNow kind={kind} />
            <label className="block text-[16px] font-semibold text-[#14231a]">
              Your message
              <textarea required maxLength={10000} className={`${inputClass} mt-1.5 text-[16px] font-normal`} value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
            </label>
            <label className="block text-[16px] font-semibold text-[#14231a]">
              Ask for a meeting time (you can skip this)
              <input type="datetime-local" className={`${inputClass} mt-1.5 text-[16px] font-normal`} value={appointment} onChange={(e) => setAppointment(e.target.value)} />
            </label>
            {error && <p role="alert" className="text-[16px] text-error">{error}</p>}
            <button className={`${primaryButton} w-full`} disabled={busy}>{busy ? 'Sending…' : <>Send <Icon name="send" className="text-[20px]" /></>}</button>
            <p className="flex items-start gap-2 text-[15px] text-on-surface-variant"><Icon name="lock" className="text-[20px]" />Only you, the person helping you and our administrators can read this.</p>
          </form>
        )}
        {!career && <AnonymousHelp />}
      </div>
    </div>
  )
}
