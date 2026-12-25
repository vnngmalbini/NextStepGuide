import { apiGet } from './apiClient'

/** Every record behind a list endpoint. The server sends 20 at a time. */
export async function fetchAll(path) {
  const all = []
  for (let page = 1; ; page++) {
    const data = await apiGet(page === 1 ? path : `${path}${path.includes('?') ? '&' : '?'}page=${page}`)
    if (!data.results) return data
    all.push(...data.results)
    if (!data.next) return all
  }
}
