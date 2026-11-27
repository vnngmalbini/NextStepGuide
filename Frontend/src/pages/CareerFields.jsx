import { useState } from 'react'
import { useApiResource } from '../hooks/useApiResource'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import NextStep from '../components/ui/NextStep'
import CareerPhoto from '../components/career/CareerPhoto'
import { careerPhoto } from '../data/careerImages'
import { CardGridSkeleton } from '../components/ui/Skeleton'

export default function CareerFields() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApiResource(`/careers/?view=cards&page=${page}`, { keepPreviousData: true })
  const careers = data?.results ?? []

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-10 md:px-margin-desktop">
      <p className="mb-3 font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary">Explore careers</p>
      <h1 className="font-display-lg text-[32px] font-bold leading-tight tracking-[-0.02em] text-[#14231a] md:text-[40px]">
        Careers worth considering
      </h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-on-surface-variant">
        Explore individual careers, learn what the work involves, and follow each one to related courses and
        institutions. These are starting points for exploration, not a decision about your future.
      </p>

      {loading && data && <p role="status" className="mt-6 text-sm text-on-surface-variant">Updating careers...</p>}
      {error && data && <p role="alert" className="mt-6 text-error">{error} <button onClick={reload} className="underline">Retry</button></p>}
      {loading && !data ? (
        <CardGridSkeleton count={6} variant="career" className="mt-10" />
      ) : error && !data ? (
        <div className="mt-10 rounded-2xl border border-dashed border-outline-variant bg-white p-8 text-center">
          <p className="text-on-surface">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-auto pt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-label-md text-on-primary"
          >
            Try again
          </button>
        </div>
      ) : careers.length === 0 ? (
        <p className="mt-10 text-on-surface-variant">Careers will appear here once they are published.</p>
      ) : (
        <ul className="card-grid mt-10 sm:grid-cols-2 lg:grid-cols-3">
          {careers.map((career) => (
            <li key={career.id} className="min-w-0 h-full">
              <Link
                to={`/careers/${career.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-outline-variant/60 bg-white transition-colors hover:border-primary/40"
              >
                <CareerPhoto
                  photo={careerPhoto(career.title)}
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  aspect="4/3"
                  className="bg-[#eef2e9]"
                />
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="min-h-[3.25rem] break-words text-[18px] font-semibold text-[#14231a] group-hover:text-primary">{career.title}</h2>
                  {career.career_path?.title && (
                    <p className="mt-1 text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                      {career.career_path.title}
                    </p>
                  )}
                  {career.summary && (
                    <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{career.summary}</p>
                  )}
                  {career.typical_earnings && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                      <Icon name="payments" className="text-[16px] text-primary" aria-hidden="true" />
                      {career.typical_earnings}
                    </p>
                  )}
                  <span className="mt-auto pt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    Explore this career
                    <Icon name="arrow_forward" className="text-[16px]" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data?.count > 18 && <nav aria-label="Career pages" className="mt-6 flex flex-wrap items-center justify-center gap-4">
        <button disabled={loading || page === 1} onClick={() => setPage(n => n - 1)} className="rounded-xl border border-outline-variant px-4 py-2 disabled:opacity-40">Previous</button>
        <span className="text-sm">Page {page} of {Math.ceil(data.count / 18)}</span>
        <button disabled={loading || !data.next} onClick={() => setPage(n => n + 1)} className="rounded-xl bg-primary px-4 py-2 text-white disabled:opacity-40">Next</button>
      </nav>}

      <div className="mt-12">
        <NextStep
          description="Not sure which field to open first? A short quiz can suggest areas that match your interests."
          to="/career-quiz"
          action="Discover your career"
          secondaryTo="/institutions"
          secondaryAction="Browse institutions"
        />
      </div>
    </div>
  )
}
