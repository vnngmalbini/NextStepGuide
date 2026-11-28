const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const ACCESS_KEY = 'nextstepguide_access_token'
const REFRESH_KEY = 'nextstepguide_refresh_token'
const inFlightGets = new Map()
let refreshPromise = null
const responseCache = new Map()
let cacheGeneration = 0
const CATALOGUE_PATH = /^\/(careers|career-paths|courses|institutions|scholarships|learning-resources|opportunities|partners|books|free-books)(\/|\?)/
const CACHE_TTL = 60_000
export function invalidateApiCache() { cacheGeneration += 1; responseCache.clear(); inFlightGets.clear() }
function cacheKey(path) { return `${getAccessToken() || 'anonymous'}:${path}` }
export function getCachedApiData(path) {
  const entry = responseCache.get(cacheKey(path))
  return entry && Date.now() - entry.at < CACHE_TTL ? entry.data : undefined
}
async function timedFetch(url, options) {
  try { return await fetch(url, { ...options, signal: AbortSignal.timeout(20000) }) }
  catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') throw new ApiError('The request timed out. Please try again.', 408, null)
    // fetch() rejects with a bare TypeError ("Failed to fetch") when the
    // network or server can't be reached. Turn it into words a student can act on.
    if (error instanceof TypeError) {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      throw new ApiError(
        offline
          ? "You're offline. Check your internet connection and try again."
          : "We couldn't connect to NextStepGuide right now. Please check your connection and try again.",
        0,
        null,
      )
    }
    throw error
  }
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY)
}

export function setTokens({ access, refresh }) {
  if (access) localStorage.setItem(ACCESS_KEY, access)
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens() {
  invalidateApiCache()
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
  // The service worker's runtime cache no longer stores authenticated
  // responses going forward (see vite.config.js), but this clears out
  // anything already cached under an older build before that fix shipped
  // - otherwise it could keep serving this account's data (or, on a
  // shared device, the next account's requests could turn up a stale hit
  // from a previous user) until it naturally expires.
  if (typeof caches !== 'undefined') {
    caches.delete('api-get-responses').catch(() => {})
  }
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

async function parseResponse(res) {
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null }
  catch { throw new ApiError('The server returned an unreadable response. Please try again.', res.status, null) }
  if (!res.ok) {
    const message =
      data?.detail ||
      (typeof data === 'object' && data ? Object.values(data).flat().join(' ') : null) ||
      `Request failed with status ${res.status}`
    throw new ApiError(message, res.status, data)
  }
  return data
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise

  const refresh = getRefreshToken()
  if (!refresh) return false

  refreshPromise = (async () => {
    try {
      const res = await timedFetch(`${BASE_URL}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      })
      if (!res.ok) return false
      const data = await res.json()
      setTokens({ access: data.access })
      return true
    } catch {
      return false
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

/**
 * Authenticated request helper. Attaches the stored access token and, on a
 * 401, attempts exactly one silent refresh + retry before giving up.
 */
async function request(method, path, body, { retry = true } = {}) {
  const headers = body !== undefined ? { 'Content-Type': 'application/json' } : {}
  const access = getAccessToken()
  if (access) headers.Authorization = `Bearer ${access}`

  const res = await timedFetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401 && retry && getRefreshToken()) {
    const refreshed = await refreshAccessToken()
    if (refreshed) return request(method, path, body, { retry: false })
    clearTokens()
  }

  const data = await parseResponse(res)
  if (method !== 'GET') invalidateApiCache()
  return data
}

export function apiGet(path, { force = false } = {}) {
  const cached = force ? undefined : getCachedApiData(path)
  if (cached !== undefined) return Promise.resolve(cached)
  const key = cacheKey(path)
  const existing = inFlightGets.get(key)
  if (existing) return existing
  const generation = cacheGeneration
  const promise = request('GET', path).then((data) => {
    if (generation === cacheGeneration && CATALOGUE_PATH.test(path)) {
      if (responseCache.size >= 100) responseCache.delete(responseCache.keys().next().value)
      responseCache.set(key, { data, at: Date.now() })
    }
    return data
  }).finally(() => { if (inFlightGets.get(key) === promise) inFlightGets.delete(key) })
  inFlightGets.set(key, promise)
  return promise
}
export const apiPost = (path, body) => request('POST', path, body)
export const apiPatch = (path, body) => request('PATCH', path, body)
export const apiDelete = (path) => request('DELETE', path)

/**
 * Authenticated POST whose response is read as a stream (e.g. a chat reply
 * arriving word by word). Same token/refresh handling as `request`, but
 * resolves with the raw Response so the caller can read `res.body`.
 * Non-2xx responses are parsed and thrown as ApiError like everywhere else.
 */
export async function apiPostStream(path, body, { signal, retry = true } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const access = getAccessToken()
  if (access) headers.Authorization = `Bearer ${access}`

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  })

  if (res.status === 401 && retry && getRefreshToken()) {
    const refreshed = await refreshAccessToken()
    if (refreshed) return apiPostStream(path, body, { signal, retry: false })
    clearTokens()
  }

  if (!res.ok) await parseResponse(res)
  return res
}

/**
 * Multipart form submission (e.g. file uploads). Omits the JSON
 * Content-Type header so the browser can set the multipart boundary itself.
 */
export async function apiPostForm(path, formData, { retry = true } = {}) {
  const headers = {}
  const access = getAccessToken()
  if (access) headers.Authorization = `Bearer ${access}`

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: formData,
  })

  if (res.status === 401 && retry && getRefreshToken()) {
    const refreshed = await refreshAccessToken()
    if (refreshed) return apiPostForm(path, formData, { retry: false })
    clearTokens()
  }

  const data = await parseResponse(res)
  invalidateApiCache()
  return data
}

/**
 * Multipart form submission for a partial update (e.g. uploading a profile
 * picture without resending the rest of the resource). Same boundary/auth
 * handling as apiPostForm.
 */
export async function apiPatchForm(path, formData, { retry = true } = {}) {
  const headers = {}
  const access = getAccessToken()
  if (access) headers.Authorization = `Bearer ${access}`

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'PATCH',
    headers,
    body: formData,
  })

  if (res.status === 401 && retry && getRefreshToken()) {
    const refreshed = await refreshAccessToken()
    if (refreshed) return apiPatchForm(path, formData, { retry: false })
    clearTokens()
  }

  const data = await parseResponse(res)
  invalidateApiCache()
  return data
}

/**
 * Authenticated binary download. A plain <a href> can't carry the Bearer
 * token on browser navigation, so file downloads go through fetch() +
 * Blob instead - the caller turns the Blob into an object URL and clicks a
 * temporary <a download> to save it under a real filename.
 */
export async function apiGetBlob(path, { retry = true } = {}) {
  const headers = {}
  const access = getAccessToken()
  if (access) headers.Authorization = `Bearer ${access}`

  const res = await fetch(`${BASE_URL}${path}`, { headers })

  if (res.status === 401 && retry && getRefreshToken()) {
    const refreshed = await refreshAccessToken()
    if (refreshed) return apiGetBlob(path, { retry: false })
    clearTokens()
  }

  if (!res.ok) {
    throw new ApiError(`Request failed with status ${res.status}`, res.status, null)
  }
  return res.blob()
}

/**
 * Deliberately unauthenticated - never attaches an Authorization header,
 * even if the caller happens to have a valid session elsewhere. Used only
 * for the anonymous Help Centre submission, to preserve anonymity end to
 * end rather than relying solely on the backend ignoring identity.
 */
export async function apiPostAnonymous(path, body, { timeoutMs = 12000 } = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
      signal: controller.signal,
    })
    return parseResponse(res)
  } finally {
    clearTimeout(timeout)
  }
}
