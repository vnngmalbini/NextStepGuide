import { useEffect, useState } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import ContentCard from '../../components/dashboard/ContentCard'
import { apiGet } from '../../services/apiClient'
import { ResourceGridSkeleton } from '../../components/ui/Skeleton'

export default function Opportunities() {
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
    <>
      <DashboardPageHeader
        title="Internships and more"
        description="Training, work and competitions you can join."
      />
      {loading ? (
        <ResourceGridSkeleton />
      ) : loadError ? (
        <p className="text-error">{loadError}</p>
      ) : opportunities.length === 0 ? (
        <p className="text-on-surface-variant">No opportunities posted yet. Check back soon.</p>
      ) : (
        <div className="grid auto-rows-fr grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map((item) => (
            <ContentCard key={item.id} {...item} actionLabel="View Opportunity" />
          ))}
        </div>
      )}
    </>
  )
}
