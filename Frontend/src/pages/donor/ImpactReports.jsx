import { useEffect, useState } from 'react'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import ContentCard from '../../components/dashboard/ContentCard'
import Modal from '../../components/ui/Modal'
import { apiGet } from '../../services/apiClient'
import { ResourceGridSkeleton } from '../../components/ui/Skeleton'

export default function ImpactReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    apiGet('/impact-reports/')
      .then((data) => setReports(data.results ?? data))
      .catch(() => setLoadError('Could not load impact reports right now.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <DashboardPageHeader
        title="My impact"
        description="See what your giving has done."
      />

      {loading ? (
        <ResourceGridSkeleton />
      ) : loadError ? (
        <ErrorState message={loadError} />
      ) : reports.length === 0 ? (
        <EmptyState photo="student-smile" title="No news yet" text="When your giving helps a student, you will read about it here." />
      ) : (
        <div className="grid auto-rows-fr grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reports.map((item) => (
            <ContentCard
              key={item.id}
              icon={item.icon || 'insights'}
              title={item.title}
              subtitle={`Published ${new Date(item.published_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}`}
              description={item.description}
              tag={item.tag}
              actionLabel="Read it"
              onAction={() => setSelected(item)}
            />
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title}>
        {selected && (
          <div className="space-y-2">
            <p className="font-label-sm text-caption text-on-surface-variant">
              Published {new Date(selected.published_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
              {selected.project ? `: ${selected.project.title}` : ''}
            </p>
            <p className="font-body-md text-body-md text-on-surface">{selected.description}</p>
          </div>
        )}
      </Modal>
    </>
  )
}
