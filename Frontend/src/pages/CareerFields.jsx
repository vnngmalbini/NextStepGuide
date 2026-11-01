import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import NextStep from '../components/ui/NextStep'
import CareerPhoto from '../components/career/CareerPhoto'
import { fieldPhoto } from '../data/careerImages'
import { apiGet } from '../services/apiClient'

export default function CareerFields() {
  const [paths, setPaths] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    apiGet('/career-paths/')
      .then((data) => setPaths(data.results ?? data))
      .catch(() => setError("We couldn't load career fields right now."))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-10 md:px-margin-desktop">
      <p className="mb-3 font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary">Explore careers</p>
      <h1 className="font-display-lg text-[32px] font-bold leading-tight tracking-[-0.02em] text-[#14231a] md:text-[40px]">
        Paths worth considering
      </h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-on-surface-variant">
        Browse career fields, then open a field to see related roles, programmes, and institutions. These
        groupings are starting points for exploration, not a decision about your future.
      </p>

      {loading ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading career fields">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-[#eeefe8]" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-10 rounded-2xl border border-dashed border-outline-variant bg-white p-8 text-center">
          <p className="text-on-surface">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-label-md text-on-primary"
          >
            Try again
          </button>
        </div>
      ) : paths.length === 0 ? (
        <p className="mt-10 text-on-surface-variant">Career fields will appear here once they are published.</p>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paths.map((path) => (
            <li key={path.id}>
              <Link
                to={`/career-fields/${path.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-outline-variant/60 bg-white transition-colors hover:border-primary/40"
              >
                <CareerPhoto photo={fieldPhoto(path.title)} sizes="(min-width: 1024px) 360px, 100vw" className="aspect-[16/10]" />
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-[18px] font-semibold text-[#14231a] group-hover:text-primary">{path.title}</h2>
                  {path.description && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-on-surface-variant">{path.description}</p>
                  )}
                  <p className="mt-4 text-sm text-on-surface-variant">
                    {[
                      Number.isFinite(path.career_count) ? `${path.career_count} ${path.career_count === 1 ? 'career' : 'careers'}` : null,
                      Number.isFinite(path.course_count) ? `${path.course_count} ${path.course_count === 1 ? 'programme' : 'programmes'}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    Explore this field
                    <Icon name="arrow_forward" className="text-[16px]" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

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
