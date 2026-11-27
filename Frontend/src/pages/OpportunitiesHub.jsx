import { useEffect, useState } from 'react'
import ContentCard from '../components/dashboard/ContentCard'
import NextStep from '../components/ui/NextStep'
import { apiGet } from '../services/apiClient'
import { ResourceGridSkeleton } from '../components/ui/Skeleton'

export default function OpportunitiesHub() {
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    apiGet('/opportunities/')
      .then((data) => setOpportunities(data.results ?? data))
      .catch(() => setLoadError('Could not load opportunities right now.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-10 md:px-margin-desktop">
      <p className="mb-3 font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary">Learn</p>
      <h1 className="font-display-lg text-[32px] font-bold leading-tight tracking-[-0.02em] text-[#14231a] md:text-[40px]">
        Learning opportunities
      </h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-on-surface-variant">
        Internships, fellowships, competitions, and other programmes currently listed on the platform. You can
        check the provider’s website for current availability, eligibility, and deadlines before applying.
      </p>

      {loading ? (
        <ResourceGridSkeleton />
      ) : loadError ? (
        <p className="mt-10 text-error">{loadError}</p>
      ) : opportunities.length === 0 ? (
        <p className="mt-10 text-on-surface-variant">No opportunities are posted yet. Check back soon.</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((item) => (
            <ContentCard key={item.id} {...item} actionLabel="View opportunity" />
          ))}
        </div>
      )}

      <div className="mt-12">
        <NextStep
          description="Funding can be part of the same journey. Compare scholarships before you apply."
          to="/scholarships"
          action="Find scholarships"
          secondaryTo="/learning"
          secondaryAction="Browse learning resources"
        />
      </div>
    </div>
  )
}
