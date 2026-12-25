import { useEffect, useState } from 'react'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import ContentCard from '../../components/dashboard/ContentCard'
import { apiGet } from '../../services/apiClient'
import { ResourceGridSkeleton } from '../../components/ui/Skeleton'

export default function Mentorship() {
  const [mentors, setMentors] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    apiGet('/mentors/')
      .then((data) => setMentors(data.results ?? data))
      .catch(() => setLoadError('Could not load mentors right now.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <DashboardPageHeader
        title="Mentors"
        description="People who have done it and want to help you."
      />
      {loading ? (
        <ResourceGridSkeleton />
      ) : loadError ? (
        <ErrorState message={loadError} />
      ) : mentors.length === 0 ? (
        <EmptyState photo="step-next" title="No mentors yet" text="Please look again soon." />
      ) : (
        <div className="grid auto-rows-fr grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mentors.map((mentor) => (
            <ContentCard key={mentor.id} {...mentor} showPhoto={false} actionLabel="Message mentor" />
          ))}
        </div>
      )}
    </>
  )
}
