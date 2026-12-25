import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import { primaryButton } from '../../components/ui/buttonStyles'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import ContentCard from '../../components/dashboard/ContentCard'
import Modal from '../../components/ui/Modal'
import { apiGet } from '../../services/apiClient'
import { ResourceGridSkeleton } from '../../components/ui/Skeleton'

export default function SponsoredProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    apiGet('/donations/')
      .then((data) => {
        const donations = data.results ?? data
        const byId = new Map()
        donations.forEach((d) => {
          if (d.project) byId.set(d.project.id, d.project)
        })
        setProjects([...byId.values()])
      })
      .catch(() => setLoadError('Could not load your sponsored projects right now.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <DashboardPageHeader
        title="Projects I support"
        description="Where your money is helping."
      />

      {loading ? (
        <ResourceGridSkeleton />
      ) : loadError ? (
        <ErrorState message={loadError} />
      ) : projects.length === 0 ? (
        <EmptyState photo="teacher-class" title="No projects yet" text="When you give to a project, it will show here.">
          <Link to="/donate" className={primaryButton}>Give money</Link>
        </EmptyState>
      ) : (
        <div className="grid auto-rows-fr grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((item) => (
            <ContentCard
              key={item.id}
              icon={item.icon || 'handshake'}
              title={item.title}
              subtitle={[item.region, item.status].filter(Boolean).join(' · ')}
              description={item.description}
              tag={item.status === 'active' ? 'Active' : 'Finished'}
              actionLabel="See project"
              onAction={() => setSelected(item)}
            />
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title}>
        {selected && (
          <div className="space-y-2">
            <p className="font-label-sm text-caption text-on-surface-variant">
              {[selected.region, selected.status].filter(Boolean).join(' · ')}
            </p>
            <p className="font-body-md text-body-md text-on-surface">{selected.description}</p>
            <p className="font-label-md text-label-md text-primary pt-2">
              ₵{Number(selected.raised_amount).toLocaleString()} raised
              {selected.target_amount ? ` of ₵${Number(selected.target_amount).toLocaleString()} goal` : ''} from{' '}
              {selected.donor_count} donor{selected.donor_count === 1 ? '' : 's'}
            </p>
          </div>
        )}
      </Modal>
    </>
  )
}
