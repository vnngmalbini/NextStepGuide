import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import { useState } from 'react'
import { useApiResource } from '../hooks/useApiResource'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import Pager from '../components/ui/Pager'
import PhotoHero from '../components/ui/PhotoHero'
import { primaryButton } from '../components/ui/buttonStyles'
import NextStep from '../components/ui/NextStep'
import CareerPhoto from '../components/career/CareerPhoto'
import { careerPhoto } from '../data/careerImages'
import { CardGridSkeleton } from '../components/ui/Skeleton'

export default function CareerFields() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApiResource(`/careers/?view=cards&page=${page}`, { keepPreviousData: true })
  const careers = data?.results ?? []

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="lab-students" focus="30% 40%" title="See real jobs" text="Tap a picture to learn about the work.">
        <Link to="/career-quiz" className={primaryButton}>Help me choose <Icon name="arrow_forward" className="text-[20px]" /></Link>
      </PhotoHero>

      {loading && data && <p role="status" className="mt-6 text-sm text-on-surface-variant">Updating careers...</p>}
      {error && data && <ErrorNotice className="mt-6" message={error} onRetry={reload} />}
      {loading && !data ? (
        <CardGridSkeleton count={6} variant="career" className="mt-8" />
      ) : error && !data ? (
        <ErrorState className="mt-8" title="We couldn't load the careers" message={error} onRetry={reload} />
      ) : careers.length === 0 ? (
        <p className="mt-8 text-on-surface-variant">Careers will appear here once they are published.</p>
      ) : (
        <ul className="card-grid mt-8 grid-cols-2 lg:grid-cols-3">
          {careers.map((career) => (
            <li key={career.id} className="min-w-0 h-full">
              <Link
                to={`/careers/${career.id}`}
                className="photo-zoom group flex h-full flex-col overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)]"
              >
                <div className="overflow-hidden">
                  <CareerPhoto
                    photo={careerPhoto(career.title)}
                    sizes="(min-width: 1024px) 360px, 50vw"
                    aspect="4/3"
                    cover
                  />
                </div>
                <div className="flex flex-1 items-center gap-2 p-3.5 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <h2 className="line-clamp-3 break-words text-[16px] font-bold leading-snug text-[#14231a] group-hover:text-primary sm:text-[19px]">{career.title}</h2>
                    {career.summary && <p className="mt-1.5 hidden text-[16px] leading-relaxed text-on-surface-variant sm:line-clamp-2">{career.summary}</p>}
                  </div>
                  <Icon name="chevron_right" className="hidden text-[24px] text-primary sm:block" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pager label="Career pages" page={page} pages={Math.ceil((data?.count ?? 0) / 18)} hasNext={Boolean(data?.next)} loading={loading} onPage={(n) => { setPage(n); window.scrollTo(0, 0) }} />

      <div className="mt-12">
        <NextStep photo="step-discover" description="Not sure? Answer a few easy questions." to="/career-quiz" action="Start the quiz" secondaryTo="/institutions" secondaryAction="Find a school" />
      </div>
    </div>
  )
}
