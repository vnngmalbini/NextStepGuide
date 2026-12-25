import { useWorkflow } from '../../hooks/useWorkflow'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { apiPost, apiPostForm, apiGetBlob } from '../../services/apiClient'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import { adminInput, adminLabel, Badge, ConfirmDialog, FormButtons, FormError } from '../../components/admin/AdminUi'
import EmptyState from '../../components/ui/EmptyState'
import Icon from '../../components/ui/Icon'
import Modal from '../../components/ui/Modal'
import Pager from '../../components/ui/Pager'
import { LoadState } from '../../components/ui/WorkflowUi'
import { primaryButton, secondaryButton } from '../../components/ui/buttonStyles'

const TONES = { pending: 'wait', accepted: 'wait', awaiting_verification: 'wait', fulfilled: 'good' }
const STATUS = { pending: 'Needs a sponsor', accepted: 'A sponsor is buying it', awaiting_verification: 'Being checked', fulfilled: 'Form bought' }

const PROOF_FIELDS = [
  { name: 'purchase_reference', label: 'Receipt number', max: 200 },
  { name: 'form_pin', label: 'Form PIN', max: 200 },
  { name: 'serial_number', label: 'Serial number', max: 200 },
  { name: 'purchase_evidence', label: 'How and where did you buy it?', max: 10000, long: true },
]
const VERIFY_FIELDS = [{ name: 'next_steps', label: 'What should the student do next?', max: 10000, long: true }]
function RequestCard({ item, user, reload }) {
  const [operation, setOperation] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('')
  async function act(op, fields = {}) {
    if(busy) return; setBusy(true); setError(''); setNotice('')
    try { if(fields instanceof FormData) { fields.set('operation',op); await apiPostForm(`/form-sponsorships/${item.id}/transition/`,fields) } else { await apiPost(`/form-sponsorships/${item.id}/transition/`, {operation:op, ...fields}) }; setOperation(''); setNotice('Saved.'); reload() }
    catch(e) { setError(e.message) } finally {setBusy(false)}
  }
  async function download() {
    try {const blob=await apiGetBlob(`/form-sponsorships/${item.id}/evidence/`);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='purchase-receipt';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)} catch(e){setError(e.message)}
  }
  const [ask, setAsk] = useState(null)
  function submit(e) { e.preventDefault(); act(operation, new FormData(e.target)) }
  const isDonor = user.role === 'donor', isAdmin = user.role === 'admin'
  const fields = operation === 'submit' ? PROOF_FIELDS : VERIFY_FIELDS
  // act() reports its own errors on the card, so the question box just closes.
  const askRelease = () => setAsk({ title: 'Stop helping with this form?', text: 'Another sponsor will be able to buy it instead.', action: 'Yes, stop', onConfirm: () => act('release') })

  return (
    <li className="flex min-w-0 flex-col rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.05)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="break-words text-[20px] font-bold leading-snug text-[#14231a]">{item.form_title}</h2>
          <p className="mt-0.5 text-[16px] text-[#4a5142]">{item.institution}</p>
        </div>
        <Badge tone={TONES[item.status]}>{STATUS[item.status] ?? item.status_label}</Badge>
      </div>
      <dl className="mt-4 space-y-2 text-[16px] text-[#14231a]">
        {item.form_price && <div className="flex justify-between gap-4"><dt className="text-[#4a5142]">Price</dt><dd className="font-bold">₵{item.form_price}</dd></div>}
        <div className="flex justify-between gap-4"><dt className="text-[#4a5142]">Asked on</dt><dd>{new Date(item.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-[#4a5142]">Number</dt><dd>{item.id.slice(0, 8)}</dd></div>
      </dl>
      {item.supporting_information && <p className="mt-4 whitespace-pre-wrap break-words text-[16px] leading-relaxed text-[#3d4637]">{item.supporting_information}</p>}
      {item.contact_details && <p className="mt-3 whitespace-pre-wrap break-words text-[16px]"><strong>How to reach them:</strong> {item.contact_details}</p>}
      {item.next_steps && <p className="mt-4 rounded-2xl bg-[#eef5e6] px-4 py-3 text-[16px] text-[#234708]"><strong>What to do next:</strong> {item.next_steps}</p>}
      {isDonor && item.status === 'pending' && <p className="mt-4 text-[15px] text-[#4a5142]">Check the price with the school before you buy. Only our admins see the student's private details.</p>}
      {isAdmin && item.purchase_reference && (
        <details className="mt-4 rounded-2xl border border-outline-variant/60 px-4">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Receipt details (private)</summary>
          <dl className="space-y-2 pb-4 text-[16px]">{PROOF_FIELDS.map((f) => <div key={f.name}><dt className="text-[#4a5142]">{f.label}</dt><dd className="break-words font-semibold">{item[f.name]}</dd></div>)}</dl>
        </details>
      )}
      {error && <div className="mt-4"><FormError>{error}</FormError></div>}
      {notice && <p role="status" className="mt-4 text-[16px] font-semibold text-primary">{notice}</p>}
      <div className="mt-auto flex flex-wrap gap-2.5 pt-5 max-sm:[&>*]:w-full">
        {isDonor && item.status === 'pending' && <button type="button" className={primaryButton} disabled={busy} onClick={() => setAsk({ title: 'Buy this form?', text: `You will buy “${item.form_title}” for this student and then send us the receipt.`, action: 'Yes, I will buy it', danger: false, onConfirm: () => act('accept') })}>I will buy this form</button>}
        {item.is_sponsor && item.status === 'accepted' && <button type="button" className={primaryButton} disabled={busy} onClick={() => setOperation('submit')}>I have bought it</button>}
        {((item.is_sponsor || isAdmin) && item.status === 'accepted') && <button type="button" className={secondaryButton} disabled={busy} onClick={askRelease}>Stop helping</button>}
        {isAdmin && item.status === 'awaiting_verification' && (
          <>
            <button type="button" className={primaryButton} disabled={busy} onClick={() => setOperation('verify')}>The receipt is right</button>
            <button type="button" className={secondaryButton} disabled={busy} onClick={() => act('return')}>Send back to fix</button>
          </>
        )}
        {item.has_purchase_file && <button type="button" className={secondaryButton} onClick={download}><Icon name="download" className="text-[20px]" /> Receipt</button>}
        {item.application_url && <a className={secondaryButton} href={item.application_url} target="_blank" rel="noopener noreferrer">School website <Icon name="open_in_new" className="text-[18px]" /></a>}
        {item.conversation && !isDonor && <Link className={secondaryButton} to={`/dashboard/${user.role}/messages?conversation=${item.conversation}`}><Icon name="chat_bubble" className="text-[20px]" /> Open message</Link>}
      </div>

      <Modal open={Boolean(operation)} onClose={() => setOperation('')} title={operation === 'submit' ? 'Send us the receipt' : 'Tell the student what to do'} size="md">
        <FormError>{error}</FormError>
        <form onSubmit={submit} className="space-y-5">
          {fields.map((f) => (
            <label key={f.name} className="block">
              <span className={adminLabel}>{f.label}</span>
              {f.long ? <textarea required rows={3} maxLength={f.max} name={f.name} className={adminInput} /> : <input required maxLength={f.max} name={f.name} className={adminInput} />}
            </label>
          ))}
          {operation === 'submit' && <label className="block"><span className={adminLabel}>Photo or PDF of the receipt <span className="font-normal text-[#4a5142]">(if you have one, up to 10 MB)</span></span><input name="purchase_file" type="file" accept="application/pdf,image/png,image/jpeg" className={adminInput} /></label>}
          {operation === 'submit' && <p className="text-[15px] text-[#4a5142]">Only you and our admins can see this.</p>}
          <FormButtons submitting={busy} label="Send" onCancel={() => setOperation('')} />
        </form>
      </Modal>
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </li>
  )
}

const INTRO = {
  donor: { text: 'Buy a school form for a student who cannot pay.', empty: 'No student is waiting right now. Please look again soon.' },
  admin: { text: 'Check receipts and tell students what to do next.', empty: 'When a student asks for help, it will show here.' },
  youth: { text: 'Someone kind can buy your school form for you.', empty: 'Pick the school form you need and ask for help to pay.' },
}

export default function FormSponsorships() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const resource = useWorkflow(`/form-sponsorships/?page=${page}`)
  const intro = INTRO[user.role] ?? INTRO.youth
  const items = resource.data?.results ?? []
  const pick = user.role === 'youth' && <Link to="/forms" className={primaryButton}>Pick a school form</Link>

  return (
    <>
      <DashboardPageHeader title={user.role === 'donor' ? 'Help pay for forms' : 'Help to pay for forms'} description={intro.text} action={items.length > 0 && pick} />
      <LoadState variant="sponsorships" {...resource} retry={resource.reload}>
        {items.length === 0 ? <EmptyState photo="step-scholarships" title="Nothing here yet" text={intro.empty}>{pick}</EmptyState> : (
          <ul className="grid gap-4 lg:grid-cols-2 lg:gap-5">{items.map((item) => <RequestCard key={item.id} item={item} user={user} reload={resource.reload} />)}</ul>
        )}
        <Pager label="More forms" page={page} hasNext={Boolean(resource.data?.next)} onPage={setPage} />
      </LoadState>
    </>
  )
}
