import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGet, apiPost, apiPatch } from '../../services/apiClient'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'

const statuses = ['pending', 'processing', 'completed', 'partially_completed', 'failed', 'awaiting_review']
const button = 'rounded-lg border border-outline-variant bg-white px-3 py-2 text-sm font-semibold text-[#14231a] disabled:opacity-40'
const input = 'w-full rounded-lg border border-outline-variant bg-white p-2 text-sm'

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
    } catch (err) { setError(err.message || 'Could not load import progress.') }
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
    catch (err) { setError(err.message || 'The action failed. No source data was deleted.') }
    finally { setBusy(false) }
  }
  async function start(ids) {
    const result = await apiPost('/programme-imports/runs/', ids ? { institution_ids: ids, refresh: true } : {})
    setRunId(result.id); setPage(1); setStatus(''); setNotice(`Queued ${result.total} institutions. The server worker will process them in batches.`)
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
      setNotice('Source saved. Queue a retry to check the corrected source.'); setSelected(null)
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
      setNotice('Scheduled refresh enabled. The persistent server worker must be running.')
    })
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader title="Programme imports" description="Official-source imports, institution coverage, and editorial review" />
      <p className="rounded-xl border bg-white p-4 text-sm text-on-surface-variant">Imports run in the server worker, not in this browser. Closing this page does not cancel a run. Missing facts remain unpublished, manual edits are preserved, and source failures never delete existing programmes.</p>
      {worker && <p role="status" className="text-sm">Background worker: {worker.worker_available ? 'recently active' : 'not detected — queued work waits for the server worker'}</p>}
      {error && <p role="alert" className="rounded-lg bg-error-container p-3 text-on-error-container">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-[#eef5e6] p-3 text-[#2f5c00]">{notice}</p>}
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 font-semibold text-white disabled:opacity-40" onClick={() => action(() => start())}>Import programmes for all institutions</button>
        {runId && <><button disabled={busy} className={button} onClick={() => action(() => apiPost(`/programme-imports/runs/${runId}/retry_failed/`, {}))}>Retry failed institutions</button><button disabled={busy} className={button} onClick={() => action(() => apiPost(`/programme-imports/runs/${runId}/resume/`, {}))}>Resume incomplete institutions</button></>}
        <Link className={button} to="/programmes">Public programme directory</Link>
      </div>
      <form onSubmit={findInstitution} className="flex gap-2"><input aria-label="Find institution to import" name="search" required placeholder="Find an institution for a single import" className={input} /><button disabled={busy} className={button}>Find</button></form>
      {!!matches.length && <div className="space-y-2 rounded-xl border bg-white p-4">{matches.map((institution) => <div key={institution.id} className="flex items-center justify-between gap-3 text-sm"><span>{institution.name}</span><button className={button} disabled={busy} onClick={() => action(() => start([institution.id]))}>Import / refresh</button></div>)}</div>}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">{statuses.map((value) => <div key={value} className="rounded-xl border bg-white p-4"><p className="text-xs capitalize text-outline">{value.replaceAll('_', ' ')}</p><strong className="text-2xl">{run?.statuses?.[value] || 0}</strong></div>)}</div>
      {run && <div className="space-y-2"><label className="text-sm" htmlFor="import-progress">{(run.statuses?.pending || 0) + (run.statuses?.processing || 0)} remaining · {run.accounted_for} of {run.total} institutions accounted for</label><progress id="import-progress" className="w-full accent-emerald-700" max={Math.max(1, run.total)} value={run.total - (run.statuses?.pending || 0) - (run.statuses?.processing || 0)} /><p className="text-sm">Programmes created: {run.counts?.created || 0} · updated: {run.counts?.updated || 0} · unchanged: {run.counts?.unchanged || 0} · flagged: {run.counts?.flagged || 0} · failed source requests: {run.counts?.failed || 0}</p></div>}
      <div className="flex flex-wrap gap-3"><select aria-label="Import history" value={runId} onChange={(event) => { setRunId(event.target.value); setPage(1) }} className={input + ' max-w-md'}><option value="">Import history</option>{runs.map((item) => <option key={item.id} value={item.id}>{new Date(item.created_at).toLocaleString()} · {item.total} institutions · {item.status}</option>)}</select><select aria-label="Institution import status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} className={input + ' max-w-xs'}><option value="">All statuses</option>{statuses.map((value) => <option key={value}>{value}</option>)}</select></div>
      <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-[#f6f8f3]"><tr>{['Institution', 'Status', 'Counts / reason', 'Controls'].map((title) => <th key={title} className="p-3">{title}</th>)}</tr></thead><tbody>{(jobs?.results ?? []).map((job) => <tr key={job.id} className="border-t"><td className="p-3"><Link to={`/institutions/${job.institution}`} className="font-semibold text-primary underline">{job.institution_name}</Link><p className="text-xs">Attempts: {job.attempts}</p></td><td className="p-3">{job.status.replaceAll('_', ' ')}</td><td className="max-w-sm p-3"><p>{job.counts?.created || 0} created · {job.counts?.updated || 0} updated · {job.counts?.flagged || 0} flagged</p><p className="mt-1 break-words text-xs text-on-surface-variant">{job.reason || 'No failure reported'}</p></td><td className="p-3"><div className="flex flex-wrap gap-2"><button className={button} onClick={() => edit(job)}>Sources & history</button><button disabled={busy || job.status === 'processing'} className={button} onClick={() => action(() => apiPost(`/programme-imports/jobs/${job.id}/retry/`, {}))}>{job.status === 'completed' ? 'Refresh' : 'Retry / resume'}</button></div></td></tr>)}</tbody></table></div>
      <div className="flex items-center gap-4"><button className={button} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} · {jobs?.count || 0} institutions</span><button className={button} disabled={!jobs?.next} onClick={() => setPage(page + 1)}>Next</button></div>
      {selected && <section className="space-y-4 rounded-2xl border bg-white p-5"><div className="flex justify-between gap-3"><h2 className="text-lg font-bold">{selected.institution_name}: official sources</h2><button className={button} onClick={() => setSelected(null)}>Close</button></div><form key={selected.id} onSubmit={saveSource} className="space-y-3"><label className="block text-sm">Official website<input name="official_url" type="url" defaultValue={selected.source?.official_url || ''} className={input} /></label><label className="block text-sm">Programme, faculty, admissions or PDF seed URLs (one per line)<textarea name="seed_urls" defaultValue={selected.source?.seed_urls?.join('\n') || ''} className={input} /></label><label className="block text-sm">Additional approved hostnames (comma separated)<input name="allowed_hosts" defaultValue={selected.source?.allowed_hosts?.join(', ') || ''} className={input} /></label><label className="flex items-center gap-2 text-sm"><input name="approved" type="checkbox" defaultChecked={selected.source?.approval === 'approved'} />I verified that this website and any additional hosts belong to this institution.</label><button disabled={busy} className={button}>Save source URLs</button></form><p className="text-xs text-outline">Search candidates require independent identity confirmation; they are never auto-approved.</p>{selected.source?.candidate_urls?.map((url) => <p key={url}><a className="break-all text-sm text-primary underline" href={url} target="_blank" rel="noopener noreferrer">{url}</a></p>)}<details><summary className="cursor-pointer font-semibold">Page history & conflicts</summary><div className="mt-3 space-y-3">{history?.pages?.map((item) => <p key={item.url} className="break-all text-xs">{item.status} · {item.url} · {item.reason} · {item.programmes_found} candidates</p>)}{history?.issues?.map((item) => <div key={item.id} className="space-y-2 rounded-lg border p-3 text-sm"><p>{item.kind}: {item.message}</p><pre className="overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(item.proposed, null, 2)}</pre>{!item.resolved && <form onSubmit={(event) => { event.preventDefault(); const resolution = new FormData(event.currentTarget).get('resolution'); action(async () => { await apiPatch(`/programme-imports/issues/${item.id}/`, { resolved: true, resolution }); await edit(selected) }) }} className="flex gap-2"><input name="resolution" required placeholder="Editorial decision; existing records are not overwritten" className={input} /><button className={button} disabled={busy}>Resolve</button></form>}</div>)}</div></details></section>}
      <section className="space-y-3 rounded-xl border bg-white p-5"><h2 className="text-lg font-bold">Optional scheduled refreshes</h2><p className="text-sm text-on-surface-variant">Disabled until an administrator enables one. Schedules use the same persistent worker. Scope: {selected?.institution_name || 'all institutions'}.</p><form onSubmit={addSchedule} className="flex items-center gap-3"><label className="text-sm">Every <input name="days" type="number" min="1" max="365" defaultValue="30" className="w-20 rounded border p-2" /> days</label><button disabled={busy} className={button}>Enable scheduled refresh</button></form>{schedules.map((schedule) => <div key={schedule.id} className="flex items-center justify-between gap-3 text-sm"><span>{schedule.institution || 'All institutions'} · every {schedule.interval_days} days · {schedule.enabled ? 'enabled' : 'disabled'}</span><button className={button} disabled={busy} onClick={() => action(() => apiPatch(`/programme-imports/schedules/${schedule.id}/`, { enabled: !schedule.enabled }))}>{schedule.enabled ? 'Disable' : 'Enable'}</button></div>)}</section>
    </div>
  )
}
