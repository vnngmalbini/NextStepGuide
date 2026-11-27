import { useWorkflow } from '../../hooks/useWorkflow'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiPost } from '../../services/apiClient'
import { useAuth } from '../../context/AuthContext'
import { LoadState, Pages, inputClass, buttonClass } from '../../components/ui/WorkflowUi'
export default function ExpertDesk() {
  const {user} = useAuth(), [page,setPage] = useState(1), [specialty,setSpecialty] = useState('career'), [available,setAvailable] = useState(false), [error,setError] = useState(''), [busy,setBusy] = useState(false)
  const resource = useWorkflow(`/conversations/queue/?page=${page}`)
  useEffect(() => {
    if(!available) return
    let active=true
    const heartbeat=()=> { if(document.hidden) return; apiPost('/conversations/presence/', {specialty,available:true}).catch(e=>{if(active){setError(e.message);setAvailable(false)}}) }
    heartbeat(); const timer=setInterval(heartbeat,45000)
    return ()=>{active=false;clearInterval(timer);apiPost('/conversations/presence/',{specialty,available:false}).catch(()=>{})}
  },[available,specialty])
  const reloadQueue = resource.reload
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)reloadQueue()},30000);return()=>clearInterval(timer)},[reloadQueue])
  async function claim(id) {if(busy)return;setBusy(true);setError('');try{await apiPost(`/conversations/${id}/assign/`,{});resource.reload()}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <section className="space-y-5"><h1 className="text-3xl font-bold">Human Expert Desk</h1><p>Expert access requires an administrator approved staff account. Set your specialty and remain on this page while available. Availability expires automatically if this page disconnects.</p><label className="block">Specialty<select disabled={available} value={specialty} onChange={e=>setSpecialty(e.target.value)} className={inputClass}>{['career','general','financial_hardship','family_pressure','pregnancy','re_enrolment'].map(k=><option key={k} value={k}>{k.replaceAll('_',' ')}</option>)}</select></label><button className={buttonClass} onClick={()=>{setError('');setAvailable(!available)}}>{available?'Stop accepting new requests':'I am available'}</button><p role="status">{available?'Availability heartbeat enabled.':'You are not advertising availability.'}</p><Link className="underline" to={`/dashboard/${user.role}/messages`}>Open assigned conversations</Link>{error&&<p role="alert" className="text-error">{error}</p>}<button className="underline" onClick={resource.reload}>Refresh pending requests</button><LoadState {...resource} retry={resource.reload}>{resource.data?.results?.map(c=><article key={c.id} className="border rounded-xl p-5 space-y-3"><h2 className="font-bold">{c.subject}</h2><p>{c.kind.replaceAll('_',' ')} | {new Date(c.created_at).toLocaleString()}</p>{c.appointment&&<p>Requested appointment: {new Date(c.appointment).toLocaleString()} (confirm with the applicant)</p>}<button disabled={busy} className={buttonClass} onClick={()=>claim(c.id)}>Accept and respond</button></article>)}{!resource.data?.results?.length&&<p className="p-6 border rounded-xl">No pending requests for your specialty.</p>}<Pages data={resource.data} page={page} setPage={setPage}/></LoadState></section>
}
