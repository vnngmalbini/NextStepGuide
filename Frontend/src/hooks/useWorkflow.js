import { useApiResource } from './useApiResource'

// Keep loaded content visible during a refresh, while ending skeletons on failure.
export function useWorkflow(path) {
  const resource = useApiResource(path)
  return { ...resource, loading: resource.loading && resource.data == null }
}
