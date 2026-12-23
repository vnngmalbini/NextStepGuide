import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import ContentCard from '../components/dashboard/ContentCard'
import EmptyState from '../components/ui/EmptyState'
import NextStep from '../components/ui/NextStep'
import PhotoHero from '../components/ui/PhotoHero'
import { useApiResource } from '../hooks/useApiResource'
import { ResourceGridSkeleton } from '../components/ui/Skeleton'

export default function OpportunitiesHub() {
  const { data, loading, error, reload } = useApiResource('/opportunities/')
  const opportunities = data?.results ?? data ?? []

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="students-robotics" focus="45% 30%" title="Try something new" text="Internships, competitions and programmes. Check dates on the provider’s website before you apply." />

      {loading && opportunities.length === 0 ? (
        <ResourceGridSkeleton />
      ) : error && opportunities.length === 0 ? (
        <ErrorState className="mt-8" title="We couldn't load the list" message={error} onRetry={reload} />
      ) : opportunities.length === 0 ? (
        <EmptyState className="mt-8" photo="agric-team" title="Nothing here yet" text="Please check again soon." />
      ) : (
        <>
          {error && <ErrorNotice className="mt-6" message={`${error} Showing the last list we have.`} onRetry={reload} />}
          <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {opportunities.map((item) => (
              <ContentCard key={item.id} {...item} actionLabel="See more" />
            ))}
          </div>
        </>
      )}

      <div className="mt-12">
        <NextStep photo="step-scholarships" description="Need money for school?" to="/scholarships" action="Find scholarships" secondaryTo="/learning" secondaryAction="Free lessons" />
      </div>
    </div>
  )
}
