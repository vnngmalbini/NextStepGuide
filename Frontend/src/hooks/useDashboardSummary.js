import { useCallback, useEffect, useState } from 'react'
import { fetchDashboardSummary } from '../services/dashboardService'

export function useDashboardSummary(role) {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision(n => n + 1), [])
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetchDashboardSummary(role).then(data => {
      if (!cancelled) setSummary(data)
    }).catch(() => {
      if (!cancelled) setError('Could not load your dashboard right now.')
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [role, revision])
  return { summary, loading, error, reload }
}
