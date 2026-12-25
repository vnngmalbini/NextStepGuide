import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import { adminInput, adminLabel, Badge, FormError } from '../../components/admin/AdminUi'
import Avatar from '../../components/ui/Avatar'
import EmptyState from '../../components/ui/EmptyState'
import Icon from '../../components/ui/Icon'
import Pager from '../../components/ui/Pager'
import { LoadState } from '../../components/ui/WorkflowUi'
import { primaryButton, secondaryButton } from '../../components/ui/buttonStyles'
import { useAuth } from '../../context/AuthContext'
import { useWorkflow } from '../../hooks/useWorkflow'
import { apiPost } from '../../services/apiClient'

const CHECK_EVERY = 30000
const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Runs `reload` now and then while the page is being looked at. */
function useRegularCheck(reload) {
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) reload() }, CHECK_EVERY)
    return () => clearInterval(timer)
  }, [reload])
}

function Thread({ id, onChange }) {
  const [page, setPage] = useState(1)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const resource = useWorkflow(`/conversations/${id}/messages/?page=${page}`)
  useRegularCheck(resource.reload)

  useEffect(() => {
    if (!resource.data) return
    apiPost(`/conversations/${id}/read/`, {}).then(onChange).catch((e) => setError(e.message))
  }, [id, resource.data, onChange])

  async function send(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await apiPost(`/conversations/${id}/messages/`, { body })
      setBody('')
      await resource.reload()
      onChange()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-w-0">
      <LoadState {...resource} retry={resource.reload}>
        <ul aria-live="polite" className="max-h-[55vh] space-y-4 overflow-y-auto overscroll-contain pr-1">
          {[...(resource.data?.results ?? [])].reverse().map((m) => (
            <li key={m.id} className="flex gap-3">
              <Avatar name={m.author} size="sm" />
              <div className={`min-w-0 flex-1 rounded-2xl rounded-tl-md px-4 py-3 ${m.automated ? 'bg-[#eef0ea]' : 'bg-[#eef5e6]'}`}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-[15px] text-[#4a5142]">
                  <strong className="text-[#14231a]">{m.author}{m.automated && <span className="font-normal"> (sent by the site)</span>}</strong>
                  <time dateTime={m.created_at}>{when(m.created_at)}</time>
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-[16px] leading-relaxed text-[#14231a]">{m.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <Pager label="Older messages" page={page} hasNext={Boolean(resource.data?.next)} onPage={setPage} />
      </LoadState>
      <form className="mt-5 border-t border-[#e3e5dc] pt-5" onSubmit={send}>
        <FormError>{error}</FormError>
        <label htmlFor="reply" className={adminLabel}>Write back</label>
        <textarea id="reply" className={adminInput} required maxLength={10000} rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
        <button disabled={busy} className={`${primaryButton} mt-3 max-sm:w-full`}><Icon name="send" className="text-[20px]" />{busy ? 'Sending…' : 'Send'}</button>
      </form>
    </div>
  )
}

function Updates() {
  const [page, setPage] = useState(1)
  const updates = useWorkflow(`/notifications/?page=${page}`)
  useRegularCheck(updates.reload)
  const items = updates.data?.results ?? updates.data ?? []

  return (
    <details className="group mb-5 rounded-3xl border border-outline-variant/50 bg-white">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-3xl px-5 text-[17px] font-bold text-[#14231a] [&::-webkit-details-marker]:hidden">
        <Icon name="notifications" className="text-[22px] text-primary" /> News for you
        <Icon name="expand_more" className="ml-auto text-[24px] transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-5">
        <LoadState {...updates} retry={updates.reload}>
          {items.length === 0 && <p className="text-[16px] text-[#4a5142]">Nothing new.</p>}
          <ul className="divide-y divide-[#e9ebe3]">
            {items.map((n) => (
              <li key={n.id} className="py-3.5">
                <p className="flex flex-wrap items-center gap-2 text-[16px] font-bold text-[#14231a]">{n.title}{!n.is_read && <Badge tone="good">New</Badge>}</p>
                <p className="mt-0.5 break-words text-[16px] text-[#3d4637]">{n.message}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 text-[15px] text-[#4a5142]"><time dateTime={n.created_at}>{when(n.created_at)}</time>{n.link && <Link className="flex min-h-11 items-center font-semibold text-primary underline underline-offset-4" to={n.link}>See more</Link>}</p>
              </li>
            ))}
          </ul>
          <Pager label="More news" page={page} hasNext={Boolean(updates.data?.next)} onPage={setPage} />
        </LoadState>
      </div>
    </details>
  )
}

export default function DashboardMessages() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const resource = useWorkflow(`/conversations/?page=${page}`)
  useRegularCheck(resource.reload)

  const id = params.get('conversation')
  const conversations = resource.data?.results ?? []
  const current = conversations.find((c) => String(c.id) === id)
  const isDone = (c) => /resolved|closed/i.test(c.status)
  const canFinish = ['admin', 'counselor'].includes(user.role)

  async function finish() {
    setBusy(true)
    try {
      await apiPost(`/conversations/${id}/resolve/`, {})
      setNotice({ text: 'Marked as finished.' })
      resource.reload()
    } catch (e) {
      setNotice({ text: e.message, failed: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <DashboardPageHeader
        title="Messages"
        description="Only you and the person helping can read these."
        action={!canFinish && <Link to="/help" className={primaryButton}><Icon name="add" className="text-[22px]" /> Ask for help</Link>}
      />
      <Updates />
      <LoadState {...resource} retry={resource.reload}>
        {conversations.length === 0 && !id ? (
          <EmptyState photo="step-next" title="No messages yet" text={canFinish ? 'When someone needs help, their message will show here.' : 'Ask a question and a real person will write back.'} />
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6">
            {/* On a phone, show the list or one message, never both. */}
            <div className={id ? 'max-lg:hidden' : ''}>
              <ul className="divide-y divide-[#e9ebe3] overflow-hidden rounded-3xl border border-outline-variant/50 bg-white">
                {conversations.map((c) => (
                  <li key={c.id}>
                    <button type="button" aria-current={String(c.id) === id ? 'true' : undefined} onClick={() => { setNotice(null); setParams({ conversation: c.id }) }} className={`flex w-full items-start gap-3 p-4 text-left transition-colors ${String(c.id) === id ? 'bg-[#e3f0d6]' : 'hover:bg-[#f6f8f3]'}`}>
                      <Avatar name={c.expert_name || c.subject} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <strong className="min-w-0 break-words text-[16px] leading-snug text-[#14231a]">{c.subject}</strong>
                          {c.unread > 0 && <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[14px] font-bold text-white"><span className="sr-only">New messages: </span>{c.unread}</span>}
                        </span>
                        <span className="mt-0.5 block text-[15px] text-[#4a5142]">{isDone(c) ? 'Finished' : c.expert_name || 'Waiting for someone'} · {when(c.updated_at)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <Pager label="More messages" page={page} hasNext={Boolean(resource.data?.next)} onPage={setPage} />
            </div>
            <section aria-label="Message" className={`min-w-0 rounded-3xl border border-outline-variant/50 bg-white p-4 sm:p-6 ${id ? '' : 'max-lg:hidden'}`}>
              {id ? (
                <>
                  <div className="mb-5 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => setParams({})} className={`${secondaryButton} !px-4 lg:hidden`}><Icon name="arrow_back" className="text-[20px]" /> All messages</button>
                    {current && <h2 className="min-w-0 flex-1 basis-48 break-words text-[20px] font-bold text-[#14231a]">{current.subject}</h2>}
                    {canFinish && current && !isDone(current) && <button type="button" disabled={busy} className={secondaryButton} onClick={finish}><Icon name="check" className="text-[20px]" /> Finished</button>}
                  </div>
                  {notice && (notice.failed ? <FormError>{notice.text}</FormError> : <p role="status" className="mb-4 rounded-2xl bg-[#eef5e6] px-4 py-3 text-[16px] text-[#234708]">{notice.text}</p>)}
                  <Thread key={id} id={id} onChange={resource.reload} />
                </>
              ) : (
                <p className="flex min-h-64 flex-col items-center justify-center gap-3 text-[17px] text-[#4a5142]"><Icon name="chat_bubble" className="text-[40px] text-primary" /> Tap a message to read it.</p>
              )}
            </section>
          </div>
        )}
      </LoadState>
    </>
  )
}
