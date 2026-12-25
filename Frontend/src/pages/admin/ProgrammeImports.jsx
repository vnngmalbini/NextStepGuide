import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGet, apiPost, apiPatch } from '../../services/apiClient'
import { adminInput, Badge } from '../../components/admin/AdminUi'
import { primaryButton } from '../../components/ui/buttonStyles'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'

const statuses = ['pending', 'processing', 'completed', 'partially_completed', 'failed', 'awaiting_review']
const button = 'pressable inline-flex items-center justify-center whitespace-nowrap rounded-full border border-outline-variant bg-white px-4 text-[15px] font-semibold text-[#14231a] hover:border-primary disabled:opacity-40'
const input = adminInput
const LABELS = { pending: 'Waiting', processing: 'Working on it', completed: 'Done', partially_completed: 'Partly done', failed: 'Did not work', awaiting_review: 'Please check' }
const TONES = { pending: 'plain', processing: 'wait', completed: 'good', partially_completed: 'wait', failed: 'bad', awaiting_review: 'wait' }

export default function ProgrammeImports() {
  const [runs, setRuns] = useState([])
  const [runId, setRunId] = useState('')
  const [jobs, setJobs] = useState(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(null)
  const [history, setHistory] = useState(null)
  const [matches, setMatches] = useState([])
  const [schedules, setSchedules] = useState([])
  const [worker, setWorker] = useState(null)
  const run = runs.find((item) => item.id === runId)

  const load = useCallback(async () => {
    try {
      const historyRuns = await apiGet('/programme-imports/runs/', { force: true })
      setRuns(historyRuns)
      if (!runId && historyRuns.length) setRunId(historyRuns[0].id)
      if (runId) setJobs(await apiGet(`/programme-imports/jobs/?run=${runId}&page=${page}${status ? `&status=${status}` : ''}`, { force: true }))
      const scheduleData = await apiGet('/programme-imports/schedules/', { force: true })
      setSchedules(scheduleData.results ?? scheduleData)
      setWorker(await apiGet('/programme-imports/health/', { force: true }))
    } catch (err) { setError(err.message || 'We could not load the updates.') }
  }, [runId, page, status])
  useEffect(() => {
    let active = true
    if (active) load()
    const timer = setInterval(() => { if (active) load() }, 10000)
    return () => { active = false; clearInterval(timer) }
  }, [load]) // Each request uses the existing authenticated API client.

  async function action(operation) {
    setBusy(true); setError(''); setNotice('')
    try { await operation(); await load() }
    catch (err) { setError(err.message || 'That did not work. Nothing was deleted.') }
    finally { setBusy(false) }
  }
  async function start(ids) {
    const result = await apiPost('/programme-imports/runs/', ids ? { institution_ids: ids, refresh: true } : {})
    setRunId(result.id); setPage(1); setStatus(''); setNotice(`${result.total} schools are in line to be updated.`)
  }
  async function edit(job) {
    setSelected(job); setHistory(null)
    try { setHistory(await apiGet(`/programme-imports/jobs/${job.id}/history/`, { force: true })) }
    catch (err) { setError(err.message) }
  }
  async function saveSource(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    await action(async () => {
      await apiPatch(`/programme-imports/sources/${selected.source.id}/`, {
        official_url: form.get('official_url').trim(),
        seed_urls: form.get('seed_urls').split('\n').map((value) => value.trim()).filter(Boolean),
        allowed_hosts: form.get('allowed_hosts').split(',').map((value) => value.trim()).filter(Boolean),
        approval: form.get('approved') ? 'approved' : 'pending',
      })
      setNotice('Links saved. Press “Try again” to use them.'); setSelected(null)
    })
  }
  async function findInstitution(event) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('search')
    await action(async () => {
      const result = await apiGet(`/institutions/?view=directory&search=${encodeURIComponent(value)}`, { force: true })
      setMatches(result.results ?? result)
    })
  }
  async function addSchedule(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    await action(async () => {
      await apiPost('/programme-imports/schedules/', { enabled: true, interval_days: Number(form.get('days')), next_run_at: new Date(Date.now() + 86400000).toISOString(), institution: selected?.institution || null })
      setNotice('Done. It will now update by itself.')
    })
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader title="Course updates" description="Get the newest courses from each school's own website." />
      <p className="rounded-3xl bg-[#eef5e6] p-5 text-[16px] text-[#234708]">You can close this page while it works. Nothing you wrote by hand is changed, and no course is deleted.</p>
      {worker && <p role="status" className="text-[16px]">{worker.worker_available ? 'The updater is running.' : 'The updater is not running, so new updates will wait.'}</p>}
      {error && <p role="alert" className="rounded-lg bg-error-container p-3 text-on-error-container">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-[#eef5e6] p-3 text-[#2f5c00]">{notice}</p>}
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} className={primaryButton} onClick={() => action(() => start())}>Update all schools</button>
        {runId && <><button disabled={busy} className={button} onClick={() => action(() => apiPost(`/programme-imports/runs/${runId}/retry_failed/`, {}))}>Try the failed ones again</button><button disabled={busy} className={button} onClick={() => action(() => apiPost(`/programme-imports/runs/${runId}/resume/`, {}))}>Carry on</button></>}
        <Link className={button} to="/programmes">See the courses</Link>
      </div>
      <form onSubmit={findInstitution} className="flex gap-2"><input aria-label="Find one school to update" name="search" required placeholder="Find one school to update" className={input} /><button disabled={busy} className={button}>Find</button></form>
      {!!matches.length && <div className="space-y-2 rounded-3xl border border-outline-variant/50 bg-white p-4">{matches.map((institution) => <div key={institution.id} className="flex items-center justify-between gap-3 text-[16px]"><span>{institution.name}</span><button className={button} disabled={busy} onClick={() => action(() => start([institution.id]))}>Update</button></div>)}</div>}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">{statuses.map((value) => <div key={value} className="rounded-2xl border border-outline-variant/50 bg-white p-4"><p className="text-[15px] text-[#4a5142]">{LABELS[value]}</p><strong className="text-2xl">{run?.statuses?.[value] || 0}</strong></div>)}</div>
      {run && <div className="space-y-2"><label className="text-[16px]" htmlFor="import-progress">{(run.statuses?.pending || 0) + (run.statuses?.processing || 0)} schools left out of {run.total}</label><progress id="import-progress" className="w-full accent-emerald-700" max={Math.max(1, run.total)} value={run.total - (run.statuses?.pending || 0) - (run.statuses?.processing || 0)} /><p className="text-[16px]">New courses: {run.counts?.created || 0} · Changed: {run.counts?.updated || 0} · Same as before: {run.counts?.unchanged || 0} · To check: {run.counts?.flagged || 0} · Pages that did not open: {run.counts?.failed || 0}</p></div>}
      <div className="flex flex-wrap gap-3"><select aria-label="Past updates" value={runId} onChange={(event) => { setRunId(event.target.value); setPage(1) }} className={input + ' max-w-md'}><option value="">Past updates</option>{runs.map((item) => <option key={item.id} value={item.id}>{new Date(item.created_at).toLocaleString()} · {item.total} schools</option>)}</select><select aria-label="Show schools that are" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} className={input + ' max-w-xs'}><option value="">Show all</option>{statuses.map((value) => <option key={value} value={value}>{LABELS[value]}</option>)}</select></div>
      <div className="overflow-x-auto rounded-3xl border border-outline-variant/50 bg-white"><table className="w-full text-left text-[16px]"><thead className="bg-[#f6f8f3]"><tr>{['School', 'Status', 'What we found', 'Actions'].map((title) => <th key={title} className="p-3">{title}</th>)}</tr></thead><tbody>{(jobs?.results ?? []).map((job) => <tr key={job.id} className="border-t"><td className="p-3"><Link to={`/institutions/${job.institution}`} className="font-semibold text-primary underline">{job.institution_name}</Link><p className="text-[14px]">Tried {job.attempts} {job.attempts === 1 ? 'time' : 'times'}</p></td><td className="p-3"><Badge tone={TONES[job.status]}>{LABELS[job.status] ?? job.status}</Badge></td><td className="max-w-sm p-3"><p>{job.counts?.created || 0} new · {job.counts?.updated || 0} changed · {job.counts?.flagged || 0} to check</p><p className="mt-1 break-words text-[14px] text-on-surface-variant">{job.reason}</p></td><td className="p-3"><div className="flex flex-wrap gap-2"><button className={button} onClick={() => edit(job)}>Web links</button><button disabled={busy || job.status === 'processing'} className={button} onClick={() => action(() => apiPost(`/programme-imports/jobs/${job.id}/retry/`, {}))}>{job.status === 'completed' ? 'Update again' : 'Try again'}</button></div></td></tr>)}</tbody></table></div>
      <div className="flex items-center gap-4"><button className={button} disabled={page <= 1} onClick={() => setPage(page - 1)}>Back</button><span>Page {page} · {jobs?.count || 0} schools</span><button className={button} disabled={!jobs?.next} onClick={() => setPage(page + 1)}>Next</button></div>
      {selected && <section className="space-y-4 rounded-3xl border border-outline-variant/50 bg-white p-5"><div className="flex justify-between gap-3"><h2 className="text-[22px] font-bold">{selected.institution_name}: web links</h2><button className={button} onClick={() => setSelected(null)}>Close</button></div><form key={selected.id} onSubmit={saveSource} className="space-y-3"><label className="block text-[16px]">Official website<input name="official_url" type="url" defaultValue={selected.source?.official_url || ''} className={input} /></label><label className="block text-[16px]">Pages that list courses (one link on each line)<textarea name="seed_urls" defaultValue={selected.source?.seed_urls?.join('\n') || ''} className={input} /></label><label className="block text-[16px]">Other websites this school uses (put a comma between them)<input name="allowed_hosts" defaultValue={selected.source?.allowed_hosts?.join(', ') || ''} className={input} /></label><label className="flex items-center gap-2 text-[16px]"><input name="approved" type="checkbox" defaultChecked={selected.source?.approval === 'approved'} />I checked that these websites belong to this school.</label><button disabled={busy} className={button}>Save links</button></form><p className="text-[14px] text-outline">Links we found. Check each one before you use it.</p>{selected.source?.candidate_urls?.map((url) => <p key={url}><a className="break-all text-[16px] text-primary underline" href={url} target="_blank" rel="noopener noreferrer">{url}</a></p>)}<details><summary className="cursor-pointer font-semibold">Pages we looked at</summary><div className="mt-3 space-y-3">{history?.pages?.map((item) => <p key={item.url} className="break-all text-[14px]">{item.status} · {item.url} · {item.reason} · {item.programmes_found} candidates</p>)}{history?.issues?.map((item) => <div key={item.id} className="space-y-2 rounded-lg border p-3 text-[16px]"><p>{item.kind}: {item.message}</p><pre className="overflow-auto whitespace-pre-wrap text-[14px]">{JSON.stringify(item.proposed, null, 2)}</pre>{!item.resolved && <form onSubmit={(event) => { event.preventDefault(); const resolution = new FormData(event.currentTarget).get('resolution'); action(async () => { await apiPatch(`/programme-imports/issues/${item.id}/`, { resolved: true, resolution }); await edit(selected) }) }} className="flex gap-2"><input name="resolution" required placeholder="What did you decide?" className={input} /><button className={button} disabled={busy}>Done</button></form>}</div>)}</div></details></section>}
      <section className="space-y-3 rounded-3xl border border-outline-variant/50 bg-white p-5"><h2 className="text-[22px] font-bold">Update by itself</h2><p className="text-[16px] text-on-surface-variant">The site can look for new courses on its own. This is for {selected?.institution_name || 'all schools'}.</p><form onSubmit={addSchedule} className="flex flex-wrap items-center gap-3"><label className="text-[16px]">Every <input name="days" type="number" min="1" max="365" defaultValue="30" className="mx-1 w-24 rounded-xl border border-outline px-3 py-2" /> days</label><button disabled={busy} className={button}>Turn on</button></form>{schedules.map((schedule) => <div key={schedule.id} className="flex items-center justify-between gap-3 text-[16px]"><span>{schedule.institution || 'All schools'} · every {schedule.interval_days} days · {schedule.enabled ? 'on' : 'off'}</span><button className={button} disabled={busy} onClick={() => action(() => apiPatch(`/programme-imports/schedules/${schedule.id}/`, { enabled: !schedule.enabled }))}>{schedule.enabled ? 'Turn off' : 'Turn on'}</button></div>)}</section>
    </div>
  )
}
