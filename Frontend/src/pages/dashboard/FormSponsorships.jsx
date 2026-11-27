import { useWorkflow } from '../../hooks/useWorkflow'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { apiPost, apiPostForm, apiGetBlob } from '../../services/apiClient'
import { LoadState, Pages, inputClass, buttonClass } from '../../components/ui/WorkflowUi'
function RequestCard({ item, user, reload }) {
  const [operation, setOperation] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('')
  async function act(op, fields = {}) {
    if(busy) return; setBusy(true); setError(''); setNotice('')
    try { if(fields instanceof FormData) { fields.set('operation',op); await apiPostForm(`/form-sponsorships/${item.id}/transition/`,fields) } else { await apiPost(`/form-sponsorships/${item.id}/transition/`, {operation:op, ...fields}) }; setOperation(''); setNotice('Request updated.'); reload() }
    catch(e) { setError(e.message) } finally {setBusy(false)}
  }
  async function download() {
    try {const blob=await apiGetBlob(`/form-sponsorships/${item.id}/evidence/`);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='purchase-receipt';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)} catch(e){setError(e.message)}
  }
  function submit(e) { e.preventDefault(); act(operation, new FormData(e.target)) }
  return <article className="rounded-2xl border p-5 bg-white space-y-3 min-w-0"><h2 className="text-xl font-bold">{item.form_title}</h2><p>{item.institution}</p>{item.form_price && <p>Listed fee: GHS {item.form_price}. Confirm the current fee with the institution before purchase.</p>}{item.application_url && <a className="block underline" href={item.application_url} target="_blank" rel="noopener noreferrer">Open institution admissions page</a>}<p className="rounded-full bg-secondary-container px-3 py-1 w-fit">{item.status_label}</p><p className="text-sm">Request {item.id.slice(0,8)} | {new Date(item.created_at).toLocaleDateString()}</p>
    {item.supporting_information && <p className="whitespace-pre-wrap break-words">{item.supporting_information}</p>}{item.contact_details && <p className="whitespace-pre-wrap break-words">Private contact: {item.contact_details}</p>}
    {user.role === 'donor' && <p className="text-sm">Support this specific school application form by purchasing it on the applicant's behalf. Applicant contact details and supporting documents are shared only with administrators.</p>}
    <div className="flex flex-wrap gap-3">{user.role==='donor' && item.status==='pending' && <button className={buttonClass} disabled={busy} onClick={()=>act('accept')}>Commit to purchase</button>}
    {item.is_sponsor && item.status==='accepted' && <><button className={buttonClass} disabled={busy} onClick={()=>setOperation('submit')}>Submit purchase confirmation</button><button className="underline" disabled={busy} onClick={()=>act('release')}>Release commitment</button></>}
    {user.role==='admin' && item.status==='accepted' && <button disabled={busy} className={buttonClass} onClick={()=>act('release')}>Release commitment</button>}
    {user.role==='admin' && item.status==='awaiting_verification' && <><button className={buttonClass} disabled={busy} onClick={()=>setOperation('verify')}>Verify purchase</button><button className="underline" disabled={busy} onClick={()=>act('return')}>Return for correction</button></>}
    </div>
    {item.has_purchase_file && <button className="underline" onClick={download}>Download private purchase receipt</button>}
    {user.role==='admin' && item.purchase_reference && <details className="rounded-xl border p-3"><summary>Private purchase details</summary>{['purchase_reference','purchase_evidence','form_pin','serial_number'].map(k=><p className="break-words" key={k}><strong>{k.replaceAll('_',' ')}: </strong>{item[k]}</p>)}</details>}
    {operation && <form onSubmit={submit} className="space-y-3 rounded-xl border p-4">{(operation==='submit' ? ['purchase_reference','purchase_evidence','form_pin','serial_number'] : ['next_steps']).map(k=><label key={k} className="block">{k.replaceAll('_',' ')}<textarea required maxLength={k==='next_steps'||k==='purchase_evidence' ? 10000 : 200} name={k} className={inputClass}/></label>)}{operation==='submit' && <label className="block">Receipt file (optional, PDF/PNG/JPEG up to 10 MB)<input name="purchase_file" type="file" accept="application/pdf,image/png,image/jpeg" className={inputClass}/></label>}<p className="text-sm">Purchase details are restricted to the committing sponsor and administrators. Administrators should contact the applicant privately and include only appropriate next steps in Messages.</p><button className={buttonClass} disabled={busy}>{busy ? 'Saving...' : operation==='verify' ? 'Confirm verified purchase and notify applicant' : 'Send securely for verification'}</button><button type="button" className="ml-3 underline" onClick={()=>setOperation('')}>Cancel</button></form>}
    {item.next_steps && <p>Next steps: {item.next_steps}</p>}{item.conversation && user.role!=='donor' && <Link className="underline" to={`/dashboard/${user.role}/messages?conversation=${item.conversation}`}>Open purchase confirmation</Link>}
    {busy && <p role="status">Updating request...</p>}{error && <p role="alert" className="text-error">{error}</p>}{notice && <p role="status">{notice}</p>}
  </article>
}
export default function FormSponsorships() {
  const {user} = useAuth(), [page,setPage] = useState(1)
  const resource = useWorkflow(`/form-sponsorships/?page=${page}`)
  return <section className="space-y-5"><h1 className="text-3xl font-bold">School Form Sponsorships</h1><p>{user.role==='donor' ? 'Choose a request, purchase the form, and submit proof for administrator verification.' : user.role==='admin' ? 'Review evidence, contact applicants privately, and confirm verified purchases.' : 'Track your application form requests and verified purchase confirmations.'}</p>{user.role==='youth' && <Link to="/forms" className="underline">Choose a school application form</Link>}<button className="ml-4 underline" onClick={resource.reload}>Refresh</button>
    <LoadState variant="sponsorships" {...resource} retry={resource.reload}><div className="grid lg:grid-cols-2 gap-5">{resource.data?.results?.map(item=><RequestCard key={item.id} item={item} user={user} reload={resource.reload}/> )}</div>{!resource.data?.results?.length && <p className="border rounded-xl p-8">No sponsorship requests to show.</p>}<Pages data={resource.data} page={page} setPage={setPage}/></LoadState>
  </section>
}
