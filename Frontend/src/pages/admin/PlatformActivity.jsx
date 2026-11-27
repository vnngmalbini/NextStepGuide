import { useWorkflow } from '../../hooks/useWorkflow'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LoadState, Pages } from '../../components/ui/WorkflowUi'
export default function PlatformActivity() {
 const [page,setPage]=useState(1), resource=useWorkflow(`/platform-activity/?page=${page}`)
 return <section className="space-y-5"><h1 className="text-3xl font-bold">Platform Activity</h1><p>Stored registration, support, sponsorship, form order, payment, quiz, and server error history. Private credentials and request bodies are excluded.</p><div className="flex gap-4 flex-wrap"><Link className="underline" to="/dashboard/admin/expert-desk">Manage support requests</Link><Link className="underline" to="/dashboard/admin/sponsorships">Verify school form purchases</Link><Link className="underline" to="/dashboard/admin/messages">Messages</Link><button className="underline" onClick={resource.reload}>Refresh activity</button></div><LoadState {...resource} retry={resource.reload}>{resource.data?.results?.map(a=><article key={a.id} className="border rounded-xl p-4"><span className="text-xs uppercase text-primary">{a.category.replaceAll('_',' ')}</span><p className="font-bold">{a.summary}</p><time>{new Date(a.created_at).toLocaleString()}</time><Link className="block underline mt-2" to={a.link}>View related activity</Link></article>)}{!resource.data?.results?.length&&<p>No activity recorded yet.</p>}<Pages data={resource.data} page={page} setPage={setPage}/></LoadState></section>
}
