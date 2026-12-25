import { useCallback, useEffect, useState } from 'react'
import { fetchAll } from '../services/fetchAll'

/** Loads a whole list for an admin page, with retry and local add/change/remove. */
export function useAdminList(path) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    fetchAll(path)
      .then((data) => !cancelled && setItems(data))
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [path, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const save = useCallback((item) => setItems((prev) => (prev.some((i) => i.id === item.id) ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev])), [])
  const remove = useCallback((id) => setItems((prev) => prev.filter((i) => i.id !== id)), [])
  return { items, loading, failed, reload, save, remove }
}
