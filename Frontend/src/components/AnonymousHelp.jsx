import { useState } from 'react'
import { apiPostAnonymous } from '../services/apiClient'
import { inputClass, buttonClass } from './ui/WorkflowUi'
export default function AnonymousHelp() {
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[done,setDone]=useState(false)
 async function submit(e){e.preventDefault();if(busy)return;setBusy(true);setNotice('');try{await apiPostAnonymous('/help-requests/',Object.fromEntries(new FormData(e.target)));setDone(true)}catch(e){setNotice(e.message)}finally{setBusy(false)}}
 return <details className="border rounded-xl p-4"><summary>Prefer an anonymous submission?</summary><p className="py-3 text-sm">No account identity is attached. Avoid identifying details. Anonymous requests cannot receive private Messages replies; sign in above if you need a tracked response.</p>{done?<p role="status">Your anonymous request has been received by the support team.</p>:<form onSubmit={submit} className="space-y-3"><label className="block">Category<select name="category" className={inputClass}>{['pregnancy','family_pressure','financial_hardship','re_enrolment'].map(k=><option key={k} value={k}>{k.replaceAll('_',' ')}</option>)}</select></label><label className="block">Issue<textarea name="message" required maxLength={10000} className={inputClass}/></label><button disabled={busy} className={buttonClass}>{busy?'Sending...':'Submit anonymously'}</button>{notice&&<p role="alert" className="text-error">{notice}</p>}</form>}</details>
}
