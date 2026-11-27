import ContentCard from '../components/dashboard/ContentCard'
import NextStep from '../components/ui/NextStep'
import { useApiResource } from '../hooks/useApiResource'
import { ResourceGridSkeleton } from '../components/ui/Skeleton'

export default function LearningHub() {
  const { data, loading, error: loadError, reload } = useApiResource('/learning-resources/')
  const resources = data?.results ?? data ?? []

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-10 md:px-margin-desktop">
      <p className="mb-3 font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary">Learn</p>
      <h1 className="font-display-lg text-[32px] font-bold leading-tight tracking-[-0.02em] text-[#14231a] md:text-[40px]">
        Learning resources
      </h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-on-surface-variant">
        Free courses and study materials you can use at your own pace. Every step you take helps you understand
        your options better.
      </p>

      {loading && resources.length === 0 ? (
        <ResourceGridSkeleton />
      ) : loadError && resources.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-error" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => reload()} className="mt-3 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">
            Try again
          </button>
        </div>
      ) : resources.length === 0 ? (
        <p className="mt-10 text-on-surface-variant">No learning resources are listed yet. Check back soon.</p>
      ) : (
        <>
          {loadError && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
              {loadError} Showing the last available resources.
              <button type="button" onClick={() => reload()} className="ml-2 font-semibold underline">Retry</button>
            </div>
          )}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resources.map((item) => (
              <ContentCard key={item.id} {...item} actionLabel="Start learning" />
            ))}
          </div>
        </>
      )}

      <div className="mt-12">
        <NextStep
          description="Want book recommendations or timeless classics to read? Explore our collection of free books and curated reading guides."
          to="/books"
          action="Open books and recommendations"
          secondaryTo="/opportunities"
          secondaryAction="See other opportunities"
        />
      </div>
    </div>
  )
}
