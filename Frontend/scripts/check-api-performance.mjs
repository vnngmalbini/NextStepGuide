import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const storage = new Map()
globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }
let calls = 0
let fail = false
const latency = 150
const now = Date.now
let offset = 0
Date.now = () => now() + offset
globalThis.fetch = async () => {
  calls++
  await new Promise(resolve => setTimeout(resolve, latency))
  return { ok: !fail, status: fail ? 503 : 200, text: async () => JSON.stringify(fail ? { detail: 'Unavailable' } : { results: [{ id: 1 }] }) }
}
const source = (await readFile(new URL('../src/services/apiClient.js', import.meta.url), 'utf8')).replace('import.meta.env.VITE_API_BASE_URL', 'undefined')
const api = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
const start = performance.now()
await Promise.all([api.apiGet('/careers/'), api.apiGet('/careers/')])
const cold = performance.now() - start
assert.equal(calls, 1)
const warmStart = performance.now()
await api.apiGet('/careers/')
const warm = performance.now() - warmStart
assert.equal(calls, 1)
assert.ok(api.getCachedApiData('/careers/'))
await api.apiGet('/careers/', { force: true }); assert.equal(calls, 2)
offset += 61000
assert.equal(api.getCachedApiData('/careers/'), undefined)
await api.apiGet('/careers/'); assert.equal(calls, 3)
await api.apiPost('/careers/', {}); assert.equal(api.getCachedApiData('/careers/'), undefined)
await api.apiGet('/careers/')
api.setTokens({ access: 'another-account' }); assert.equal(api.getCachedApiData('/careers/'), undefined)
api.clearTokens(); assert.equal(api.getCachedApiData('/careers/'), undefined)
fail = true
await assert.rejects(api.apiGet('/careers/'), /Unavailable/)
assert.equal(api.getCachedApiData('/careers/'), undefined)
fail = false
await api.apiGet('/careers/')
const privateStart = calls
await api.apiGet('/users/'); await api.apiGet('/users/'); assert.equal(calls, privateStart + 2)
globalThis.fetch = async () => { throw new DOMException('Timed out', 'TimeoutError') }
await assert.rejects(api.apiGet('/courses/'), /timed out/)
console.log(JSON.stringify({ simulatedLatencyMs: latency, coldMs: +cold.toFixed(2), warmMs: +warm.toFixed(2), concurrentIdenticalRequests: 1, checks: 'deduplication, warm cache, explicit refresh, TTL, mutation invalidation, account isolation, logout, failure recovery, private endpoints uncached, timeout' }, null, 2))
