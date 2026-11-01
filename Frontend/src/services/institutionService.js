import { apiGet } from './apiClient'

/**
 * Fetch list of educational institutions with optional search, type, and region filters.
 */
export async function getInstitutions(params = {}) {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search.trim())
  if (params.type && params.type !== 'all') query.set('type', params.type)
  if (params.region && params.region !== 'all') query.set('region', params.region)

  const queryString = query.toString()
  const path = queryString ? `/institutions/?${queryString}` : '/institutions/'
  return apiGet(path)
}

/**
 * Fetch single institution by ID.
 */
export async function getInstitution(id) {
  if (!id) throw new Error('Institution ID is required')
  return apiGet(`/institutions/${id}/`)
}

/**
 * Fetch courses/programs offered by a specific institution with optional search and filters.
 */
export async function getInstitutionCourses(institutionId, params = {}) {
  if (!institutionId) throw new Error('Institution ID is required')
  const query = new URLSearchParams()
  query.set('institution', institutionId)
  if (params.search) query.set('search', params.search.trim())
  if (params.level && params.level !== 'all') query.set('level', params.level)
  if (params.faculty && params.faculty !== 'all') query.set('faculty', params.faculty)

  return apiGet(`/courses/?${query.toString()}`)
}
