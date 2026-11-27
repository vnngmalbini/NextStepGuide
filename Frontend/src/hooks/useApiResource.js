import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, getCachedApiData } from '../services/apiClient'

// Synchronous cache hydration avoids a skeleton flash on repeat navigation.
// Each request has an identity so an old filter response cannot replace a newer one.
export function useApiResource(path, { keepPreviousData = false } = {}) {
  const [state, setState] = useState(() => ({ path, data: getCachedApiData(path), error: '', loading: getCachedApiData(path) === undefined }))
  const [reloadRequest, setReloadRequest] = useState(null)
  const serial = useRef(0)
  const handledReload = useRef(null)
  const reload = useCallback(() => setReloadRequest({ path }), [path])
  useEffect(() => {
    const id = ++serial.current
    if (!path) return
    const force = reloadRequest?.path === path && handledReload.current !== reloadRequest
    if (force) handledReload.current = reloadRequest
    const cached = getCachedApiData(path)
    if (cached !== undefined && !force) {
      setState({ path, data: cached, error: '', loading: false })
      return () => { serial.current += 1 }
    }
    setState(previous => ({ path, data: cached ?? (previous.path === path || keepPreviousData ? previous.data : undefined), error: '', loading: true }))
    apiGet(path, { force }).then(data => {
      if (serial.current === id) setState({ path, data, error: '', loading: false })
    }).catch(error => {
      if (serial.current === id) setState(previous => ({ ...previous, loading: false, error: error.message || 'Could not load content. Please try again.' }))
    })
    return () => { serial.current += 1 }
  }, [path, reloadRequest, keepPreviousData])
  const cached = getCachedApiData(path)
  const current = state.path === path ? state : { ...state, data: cached ?? (keepPreviousData ? state.data : undefined), loading: true, error: '' }
  return path ? { ...current, reload } : { data: undefined, loading: false, error: '', reload }
}
