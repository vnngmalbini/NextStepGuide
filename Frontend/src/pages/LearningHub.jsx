import { useState } from 'react'
import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import ContentCard from '../components/dashboard/ContentCard'
import EmptyState from '../components/ui/EmptyState'
import NextStep from '../components/ui/NextStep'
import PhotoHero from '../components/ui/PhotoHero'
import { secondaryButton } from '../components/ui/buttonStyles'
import { useApiResource } from '../hooks/useApiResource'
import { ResourceGridSkeleton } from '../components/ui/Skeleton'

export default function LearningHub() {
  const { data, loading, error: loadError, reload } = useApiResource('/learning-resources/')
  const resources = data?.results ?? data ?? []
  const [shown, setShown] = useState(6)

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="women-laptop" focus="60% 35%" title="Learn for free" text="Free lessons. Start any time." />

      {loading && resources.length === 0 ? (
        <ResourceGridSkeleton />
      ) : loadError && resources.length === 0 ? (
        <ErrorState className="mt-8" title="We couldn't load the lessons" message={loadError} onRetry={reload} />
      ) : resources.length === 0 ? (
        <EmptyState className="mt-8" photo="student-laptop" title="No lessons yet" text="New ones are coming. You can read free books while you wait." />
      ) : (
        <>
          {loadError && <ErrorNotice className="mt-6" message={`${loadError} Showing the last list we have.`} onRetry={reload} />}
          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resources.slice(0, shown).map((item) => (
              <ContentCard key={item.id} {...item} actionLabel="Start learning" />
            ))}
          </div>
          {resources.length > shown && (
            <div className="mt-6 flex max-sm:[&>*]:grow sm:justify-center">
              <button type="button" onClick={() => setShown((n) => n + 6)} className={secondaryButton}>Show more lessons</button>
            </div>
          )}
        </>
      )}

      <div className="mt-12">
        <NextStep photo="bookshop" description="Read a whole book for free." to="/books" action="Free books" secondaryTo="/opportunities" secondaryAction="Internships and more" />
      </div>
    </div>
  )
}
