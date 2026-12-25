import { useEffect, useState } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import AdminList from '../../components/admin/AdminList'
import { AddButton, adminInput, adminLabel, Badge, ConfirmDialog, FormButtons, FormError, RowButton } from '../../components/admin/AdminUi'
import Avatar from '../../components/ui/Avatar'
import Modal from '../../components/ui/Modal'
import { GHANA_REGIONS } from '../../data/ghanaRegions'
import { useAdminList } from '../../hooks/useAdminList'
import { apiDelete, apiGet, apiPatchForm, apiPostForm, ApiError } from '../../services/apiClient'

const CONSENT = {
  granted: { label: 'Showing', tone: 'good', icon: 'check_circle' },
  pending: { label: 'Waiting', tone: 'wait', icon: 'schedule' },
  revoked: { label: 'Hidden', tone: 'bad', icon: 'block' },
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'granted', label: 'Showing', test: (s) => s.consent_status === 'granted' },
  { key: 'other', label: 'Not showing', test: (s) => s.consent_status !== 'granted' },
]

function StoryForm({ story, careerPaths, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: story?.title || '', speaker_name: story?.speaker_name || '', narrative: story?.narrative || '', region: story?.region || '',
    career_path_id: story?.career_path?.id || '', youtube_url: story?.youtube_url || '', invitation: story?.invitation || '',
  })
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const set = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError('')
    const data = new FormData()
    for (const key of ['title', 'narrative', 'youtube_url', 'invitation']) data.append(key, form[key])
    for (const key of ['speaker_name', 'region', 'career_path_id']) if (form[key] || story) data.append(key, form[key])
    if (photo) data.append('photo', photo)
    data.append('consent_status', story?.consent_status || 'granted')
    try {
      onSaved(story ? await apiPatchForm(`/stories/${story.id}/`, data) : await apiPostForm('/stories/', data))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'That did not save. Check your internet and try again.')
      setSubmitting(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={story ? 'Edit story' : 'Add story'} size="md">
      <FormError>{error}</FormError>
      <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="title" className={adminLabel}>Title</label>
          <input id="title" name="title" required value={form.title} onChange={set} className={adminInput} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="speaker_name" className={adminLabel}>Whose story is it?</label>
          <input id="speaker_name" name="speaker_name" value={form.speaker_name} onChange={set} className={adminInput} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="photo" className={adminLabel}>Their photo</label>
          <div className="flex items-center gap-4">
            {preview && <img src={preview} alt="The photo you chose" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />}
            <input id="photo" type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0] ?? null; setPhoto(file); setPreview(file ? URL.createObjectURL(file) : '') }} className="w-full min-w-0 text-[16px] text-[#3d4637] file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#e3f0d6] file:px-5 file:font-semibold file:text-[#234708]" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="narrative" className={adminLabel}>The story</label>
          <textarea id="narrative" name="narrative" required rows={6} value={form.narrative} onChange={set} className={adminInput} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="invitation" className={adminLabel}>One line about it</label>
          <textarea id="invitation" name="invitation" rows={2} maxLength={500} value={form.invitation} onChange={set} className={adminInput} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="youtube_url" className={adminLabel}>YouTube link <span className="font-normal text-[#4a5142]">(if there is a video)</span></label>
          <input id="youtube_url" type="url" name="youtube_url" value={form.youtube_url} onChange={set} className={adminInput} />
        </div>
        <div>
          <label htmlFor="region" className={adminLabel}>Region</label>
          <select id="region" name="region" value={form.region} onChange={set} className={adminInput}>
            <option value="">Choose one</option>
            {GHANA_REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="career_path_id" className={adminLabel}>Job</label>
          <select id="career_path_id" name="career_path_id" value={form.career_path_id} onChange={set} className={adminInput}>
            <option value="">Choose one</option>
            {careerPaths.map((cp) => <option key={cp.id} value={cp.id}>{cp.title}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2"><FormButtons submitting={submitting} label={story ? 'Save changes' : 'Show this story'} onCancel={onClose} /></div>
      </form>
    </Modal>
  )
}

export default function ContentManagement() {
  const list = useAdminList('/stories/?view=cards')
  const [careerPaths, setCareerPaths] = useState([])
  const [editing, setEditing] = useState(null) // null | 'new' | story
  const [ask, setAsk] = useState(null)

  useEffect(() => {
    apiGet('/career-paths/').then((data) => setCareerPaths(data.results ?? data)).catch(() => {})
  }, [])

  function askDelete(story) {
    setAsk({
      title: 'Delete this story?',
      text: `“${story.title}” will be gone for good. You cannot undo it.`,
      action: 'Delete',
      onConfirm: async () => { await apiDelete(`/stories/${story.id}/`); list.remove(story.id) },
    })
  }

  return (
    <>
      <DashboardPageHeader title="Real stories" description="True stories that young people read on the site." action={<AddButton onClick={() => setEditing('new')}>Add story</AddButton>} />
      <AdminList
        list={list}
        noun="stories"
        emptyText="Add the first story."
        searchLabel="Search by title, person or region"
        searchText={(s) => [s.title, s.speaker_name, s.region].join(' ')}
        filters={FILTERS}
        media={(s) => <Avatar name={s.speaker_name || s.title} src={s.photo} />}
        columns={[
          { label: 'Title', render: (s) => s.title },
          { label: 'Person', render: (s) => s.speaker_name },
          { label: 'Region', render: (s) => s.region },
          { label: 'Job', render: (s) => s.career_path?.title },
          { label: 'On the site', render: (s) => { const c = CONSENT[s.consent_status] ?? { label: s.consent_status }; return c.label && <Badge tone={c.tone} icon={c.icon}>{c.label}</Badge> } },
        ]}
        actions={(s) => (
          <>
            <RowButton icon="edit" onClick={() => setEditing(s)} aria-label={`Edit ${s.title}`}>Edit</RowButton>
            <RowButton tone="danger" icon="delete" onClick={() => askDelete(s)} aria-label={`Delete ${s.title}`}>Delete</RowButton>
          </>
        )}
      />
      {editing && <StoryForm story={editing === 'new' ? null : editing} careerPaths={careerPaths} onClose={() => setEditing(null)} onSaved={(saved) => { list.save(saved); setEditing(null) }} />}
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </>
  )
}
