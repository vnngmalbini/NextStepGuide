import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import { useSearchParams, Link } from 'react-router-dom'
import { useApiResource } from '../hooks/useApiResource'
import { CardGridSkeleton } from '../components/ui/Skeleton'
import Icon from '../components/ui/Icon'
import EmptyState from '../components/ui/EmptyState'
import Pager from '../components/ui/Pager'
import PhotoHero, { photoSources } from '../components/ui/PhotoHero'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'
import { subjectPhotos } from '../data/subjectPhotos'

const LEVELS = {
  bachelors: "Bachelor’s", masters: "Master’s", doctorate: 'Doctoral', hnd: 'HND',
  diploma: 'Diploma', certificate: 'Certificate', foundation: 'Foundation / Access', secondary: 'Secondary', other: 'Other',
}


const fieldClass = 'mt-1.5 w-full rounded-xl border border-outline bg-white px-4 py-3 text-[16px] text-[#14231a]'

export default function ProgrammesDirectory() {
  const [params, setParams] = useSearchParams()
  const query = new URLSearchParams(params)
  query.set('view', 'directory')
  query.set('summary', '1')
  const { data, loading, error, reload } = useApiResource(`/courses/?${query}`, { keepPreviousData: true })
  const courses = data?.results ?? []
  const photos = subjectPhotos(courses.map((course) => course.title))
  const page = Math.max(1, Number(params.get('page')) || 1)
  const filtered = ['level', 'mode', 'qualification', 'campus'].some((key) => params.get(key))
  function submit(event) {
    event.preventDefault()
    const values = new URLSearchParams()
    for (const [key, value] of new FormData(event.currentTarget)) if (String(value).trim()) values.set(key, String(value).trim())
    setParams(values)
  }
  function move(step) { const next = new URLSearchParams(params); next.set('page', String(page + step)); setParams(next) }
  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="step-institutions" focus="55% 40%" title="Find a course" text="Type a course or school name.">
        <form onSubmit={submit} className="w-full">
          <div className="flex gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Course or school name</span>
              <input type="search" name="search" defaultValue={params.get('search') || ''} key={params.get('search') || ''} placeholder="e.g. Nursing" className="w-full rounded-full border border-outline bg-white px-5 py-3 text-[16px]" />
            </label>
            <button aria-label="Search" className={`${primaryButton} max-sm:!w-12 max-sm:!px-0`}><Icon name="search" className="text-[24px]" /><span className="hidden sm:inline">Search</span></button>
          </div>
          <details className="mt-3" open={filtered || undefined}>
            <summary className="inline-flex items-center gap-2 text-[16px] font-semibold text-primary"><Icon name="tune" className="text-[20px]" />More choices</summary>
            <div className="mt-1 grid gap-3 sm:grid-cols-2">
              <label className="text-[15px] font-medium">Level
                <select name="level" defaultValue={params.get('level') || ''} className={fieldClass}>
                  <option value="">All levels</option>
                  {Object.entries(LEVELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="text-[15px] font-medium">How you study
                <select name="mode" defaultValue={params.get('mode') || ''} className={fieldClass}>
                  <option value="">Any way</option>
                  {['full-time', 'part-time', 'morning', 'evening', 'weekend', 'distance', 'online', 'sandwich'].map((mode) => <option key={mode} value={mode}>{mode[0].toUpperCase() + mode.slice(1)}</option>)}
                </select>
              </label>
              <label className="text-[15px] font-medium">Certificate
                <input name="qualification" defaultValue={params.get('qualification') || ''} placeholder="e.g. BSc" className={fieldClass} />
              </label>
              <label className="text-[15px] font-medium">Campus
                <input name="campus" defaultValue={params.get('campus') || ''} placeholder="e.g. Tamale" className={fieldClass} />
              </label>
            </div>
          </details>
        </form>
      </PhotoHero>

      <p role="status" className="mt-6 text-[16px] text-on-surface-variant">{data ? `${data.count} courses` : ''} {loading && (data ? 'Updating…' : 'Loading courses…')}</p>
      {error && (data ? <ErrorNotice className="mt-4" message={error} onRetry={reload} /> : <ErrorState className="mt-4" title="We couldn't load the courses" message={error} onRetry={reload} />)}
      {loading && !data ? <CardGridSkeleton count={6} /> : (
        <div className="mt-4 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course, index) => (
            <Link key={course.id} to={`/courses/${course.id}`} className="photo-zoom group flex min-w-0 overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:flex-col sm:!items-stretch">
              <span className="block w-24 shrink-0 self-stretch overflow-hidden bg-[#dfe6d8] sm:h-40 sm:w-full">
                <img {...photoSources(photos[index])} sizes="(min-width: 640px) 33vw, 96px" alt="" loading="lazy" decoding="async" className="h-full w-full max-w-none object-cover object-[50%_30%]" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1 p-3.5 sm:p-5">
                <span className="line-clamp-4 break-words text-[16px] font-bold leading-snug text-[#14231a] group-hover:text-primary sm:text-[19px]">{course.title}</span>
                <span className="line-clamp-2 break-words text-[15px] text-on-surface-variant">{course.institution_name}</span>
                <span className="text-[15px] text-on-surface-variant">{[LEVELS[course.level], course.duration].filter(Boolean).join(' · ')}</span>
                {course.cutoff_point && <span className="mt-1 w-fit rounded-full bg-[#fbf1dc] px-3 py-1 text-caption font-semibold text-[#5c3c00]">Reported cut-off {course.cutoff_point}</span>}
              </span>
            </Link>
          ))}
        </div>
      )}
      {!loading && !error && !data?.count && (
        <EmptyState className="mt-4" title="No course found" text="Try a shorter word, or clear your choices.">
          <button type="button" onClick={() => setParams({})} className={secondaryButton}>Clear and see all</button>
        </EmptyState>
      )}
      <Pager label="Course pages" page={page} hasNext={Boolean(data?.next)} loading={loading} onPage={(n) => { move(n - page); window.scrollTo(0, 0) }} />
    </div>
  )
}
