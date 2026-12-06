import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import { useSearchParams, Link } from 'react-router-dom'
import { useApiResource } from '../hooks/useApiResource'
import { CardGridSkeleton } from '../components/ui/Skeleton'
import CareerRoleLinks from '../components/career/CareerRoleLinks'

const LEVELS = {
  bachelors: "Bachelor’s", masters: "Master’s", doctorate: 'Doctoral', hnd: 'HND',
  diploma: 'Diploma', certificate: 'Certificate', foundation: 'Foundation / Access', secondary: 'Secondary', other: 'Other',
}

export default function ProgrammesDirectory() {
  const [params, setParams] = useSearchParams()
  const query = new URLSearchParams(params)
  query.set('view', 'directory')
  query.set('summary', '1')
  const { data, loading, error, reload } = useApiResource(`/courses/?${query}`, { keepPreviousData: true })
  const page = Math.max(1, Number(params.get('page')) || 1)
  function submit(event) {
    event.preventDefault()
    const values = new URLSearchParams()
    for (const [key, value] of new FormData(event.currentTarget)) if (String(value).trim()) values.set(key, String(value).trim())
    setParams(values)
  }
  function move(step) { const next = new URLSearchParams(params); next.set('page', String(page + step)); setParams(next) }
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-10">
      <h1 className="text-3xl font-bold text-[#14231a]">Programme directory</h1>
      <p className="text-sm text-on-surface-variant">Explore listed qualifications and study options. Missing details are marked “Not published”; confirm current requirements with the institution.</p>
      <form onSubmit={submit} className="grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        <input aria-label="Search programmes or institution" name="search" defaultValue={params.get('search') || ''} placeholder="Programme or institution" className="rounded-lg border p-2" />
        <select aria-label="Qualification level" name="level" defaultValue={params.get('level') || ''} className="rounded-lg border p-2">
          <option value="">All levels</option>{[['bachelors', 'Bachelor’s'], ['masters', 'Master’s'], ['doctorate', 'Doctoral'], ['hnd', 'HND'], ['diploma', 'Diploma'], ['certificate', 'Certificate'], ['foundation', 'Foundation / Access'], ['secondary', 'Secondary'], ['other', 'Other']].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input aria-label="Qualification" name="qualification" defaultValue={params.get('qualification') || ''} placeholder="Qualification, e.g. BSc" className="rounded-lg border p-2" />
        <input aria-label="Campus" name="campus" defaultValue={params.get('campus') || ''} placeholder="Campus" className="rounded-lg border p-2" />
        <select aria-label="Study mode" name="mode" defaultValue={params.get('mode') || ''} className="rounded-lg border p-2"><option value="">All study modes</option>{['full-time', 'part-time', 'morning', 'evening', 'weekend', 'distance', 'online', 'sandwich'].map((mode) => <option key={mode}>{mode}</option>)}</select>
        <button className="pressable rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-[#2f5c00]">Search & filter</button>
      </form>
      <p role="status" className="text-sm">{data ? `${data.count} listed programmes` : ''} {loading && (data ? 'Updating…' : 'Loading programmes…')}</p>
      {error && (data ? <ErrorNotice message={error} onRetry={reload} /> : <ErrorState title="We couldn't load the programmes" message={error} onRetry={reload} />)}
      {loading && !data ? <CardGridSkeleton count={6} /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.results ?? []).map(course => (
            <article key={course.id} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-outline-variant/60 bg-white p-5">
              <h2 className="break-words text-lg font-bold text-[#14231a]">{course.title}</h2>
              <Link to={`/institutions/${course.institution_id}`} className="break-words text-sm text-primary underline">{course.institution_name}</Link>
              <p className="text-sm text-on-surface-variant">{[LEVELS[course.level], course.duration, course.faculty].filter(Boolean).join(' · ')}</p>
              {course.cutoff_point && <p className="text-sm text-on-surface-variant">Reported cut-off {course.cutoff_point}</p>}
              <CareerRoleLinks
                careers={course.careers ?? []}
              />
              <Link to={`/courses/${course.id}`} className="mt-auto flex min-h-11 items-center self-start text-sm font-semibold text-primary underline">View programme details</Link>
            </article>
          ))}
        </div>
      )}
      {!loading && !error && !data?.count && <p>No programmes match your filters.</p>}
      <nav aria-label="Programme pages" className="flex items-center justify-center gap-4"><button disabled={loading || page <= 1} onClick={() => move(-1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Previous</button><span>Page {page}</span><button disabled={loading || !data?.next} onClick={() => move(1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Next</button></nav>
    </div>
  )
}
