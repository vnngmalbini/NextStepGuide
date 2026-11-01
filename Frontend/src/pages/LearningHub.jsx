import { useEffect, useState } from 'react'
import ContentCard from '../components/dashboard/ContentCard'
import NextStep from '../components/ui/NextStep'
import { apiGet } from '../services/apiClient'

export default function LearningHub() {
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    apiGet('/learning-resources/')
      .then((data) => setResources(data.results ?? data))
      .catch(() => setLoadError('Could not load learning resources right now.'))
      .finally(() => setLoading(false))
  }, [])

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

      {loading ? (
        <p className="mt-10 text-on-surface-variant">Loading learning resources…</p>
      ) : loadError ? (
        <p className="mt-10 text-error">{loadError}</p>
      ) : resources.length === 0 ? (
        <p className="mt-10 text-on-surface-variant">No learning resources are listed yet. Check back soon.</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((item) => (
            <ContentCard key={item.id} {...item} actionLabel="Start learning" />
          ))}
        </div>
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
