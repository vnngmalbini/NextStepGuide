import { useWorkflow } from '../../hooks/useWorkflow'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { apiPost } from '../../services/apiClient'
import { LoadState, Pages, inputClass, buttonClass } from '../../components/ui/WorkflowUi'

function Thread({ id, onChange }) {
  const [page, setPage] = useState(1), [body, setBody] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const resource = useWorkflow(`/conversations/${id}/messages/?page=${page}`)
  useEffect(() => { if(!resource.data) return; apiPost(`/conversations/${id}/read/`, {}).then(onChange).catch(e=>setError(e.message)) }, [id, resource.data, onChange])
  const reloadMessages = resource.reload
  useEffect(() => { const timer = setInterval(() => { if(!document.hidden) reloadMessages() }, 30000); return () => clearInterval(timer) }, [reloadMessages])
  async function send(e) { e.preventDefault(); if(busy) return; setBusy(true); setError(''); try { await apiPost(`/conversations/${id}/messages/`, {body}); setBody(''); await resource.reload(); onChange() } catch(e) { setError(e.message) } finally { setBusy(false) } }
  return <div className="space-y-4 min-w-0"><LoadState {...resource} retry={resource.reload}>
    <div aria-live="polite" className="space-y-3 max-h-[55vh] overflow-y-auto">{[...(resource.data?.results || [])].reverse().map(m=><article key={m.id} className={`p-4 rounded-xl border ${m.automated ? 'bg-surface-container' : 'bg-white'}`}><div className="flex flex-wrap justify-between gap-2 text-sm"><strong>{m.author}{m.automated ? ' | Automated' : ' | Human'}</strong><time dateTime={m.created_at}>{new Date(m.created_at).toLocaleString()}</time></div><p className="whitespace-pre-wrap break-words mt-2">{m.body}</p></article>)}</div>
    <Pages data={resource.data} page={page} setPage={setPage}/>
  </LoadState>{error && <p role="alert" className="text-error">{error}</p>}<form className="space-y-3" onSubmit={send}><label className="block">Reply<textarea className={inputClass} required maxLength={10000} rows={3} value={body} onChange={e=>setBody(e.target.value)}/></label><button disabled={busy} className={buttonClass}>{busy ? 'Sending...' : 'Send reply'}</button></form></div>
}
export default function DashboardMessages() {
  const { user } = useAuth(), [params, setParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const resource = useWorkflow(`/conversations/?page=${page}`)
  const [notificationPage,setNotificationPage] = useState(1)
  const notifications = useWorkflow(`/notifications/?page=${notificationPage}`)
  const reloadConversations = resource.reload, reloadNotifications = notifications.reload
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden){reloadConversations();reloadNotifications()}},30000);return()=>clearInterval(timer)},[reloadConversations,reloadNotifications])
  const id = params.get('conversation')
  const [notice, setNotice] = useState(''), [busy, setBusy] = useState(false)
  async function resolve() { setBusy(true); try { await apiPost(`/conversations/${id}/resolve/`, {}); setNotice('Request resolved.'); resource.reload() } catch(e) { setNotice(e.message) } finally {setBusy(false)} }
  return <section className="space-y-5"><h1 className="text-3xl font-bold">Messages</h1><p>Private conversations, expert replies, and administrator verified school form confirmations.</p><div className="flex flex-wrap gap-4"><Link className="underline" to="/help">Request help</Link>{user.role!=='counselor' && <Link className="underline" to={`/dashboard/${user.role}/sponsorships`}>Sponsorship requests</Link>}<button className="underline" onClick={resource.reload}>Refresh conversations</button></div>
    <details className="rounded-xl border p-4"><summary>Notifications and sponsorship updates</summary><LoadState {...notifications} retry={notifications.reload}>{(notifications.data?.results || notifications.data || []).map(n=><article className="border-b py-3" key={n.id}><strong>{!n.is_read ? 'Unread: ' : ''}{n.title}</strong><p>{n.message}</p><time className="text-sm">{new Date(n.created_at).toLocaleString()}</time>{n.link && <Link className="ml-3 underline" to={n.link}>View details</Link>}</article>)}<Pages data={notifications.data} page={notificationPage} setPage={setNotificationPage}/></LoadState></details>
    <div className="grid md:grid-cols-[280px_minmax(0,1fr)] gap-5"><aside className="border rounded-xl p-3"><LoadState {...resource} retry={resource.reload}>{!(resource.data?.results?.length) && <p className="p-4">No conversations yet. Send a help or career counselling request to get started.</p>}{resource.data?.results?.map(c=><button key={c.id} onClick={()=>setParams({conversation:c.id})} className={`w-full text-left p-4 border-b ${id===c.id ? 'bg-secondary-container' : ''}`}><strong>{c.subject}</strong>{c.unread>0 && <span className="ml-2 rounded-full bg-primary px-2 text-white">{c.unread} unread</span>}<p className="text-sm">{c.expert_name || 'Awaiting expert'} | {c.status}</p><time className="text-xs">{new Date(c.updated_at).toLocaleString()}</time></button>)}<Pages data={resource.data} page={page} setPage={setPage}/></LoadState></aside><main className="min-w-0 border rounded-xl p-4">{id ? <><Thread key={id} id={id} onChange={resource.reload}/>{['admin','counselor'].includes(user.role) && <button disabled={busy} className={`${buttonClass} mt-4`} onClick={resolve}>Resolve request</button>}</> : <p className="p-10 text-center">Select a conversation to view its history.</p>}{notice && <p role="status">{notice}</p>}</main></div>
  </section>
}
