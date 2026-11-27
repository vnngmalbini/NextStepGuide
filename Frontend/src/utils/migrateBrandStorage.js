// One-time compatibility for browser state saved before the brand rename.
// Keep the legacy prefix only here; application code uses NextStepGuide keys.
const LEGACY_PREFIX = 'dera_'
for (const name of ['localStorage', 'sessionStorage']) {
  try {
    const storage = window[name]
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
    for (const key of keys) {
      if (!key?.startsWith(LEGACY_PREFIX)) continue
      const nextKey = `nextstepguide_${key.slice(LEGACY_PREFIX.length)}`
      if (storage.getItem(nextKey) === null) storage.setItem(nextKey, storage.getItem(key))
      storage.removeItem(key)
    }
  } catch {
    // Storage may be disabled by browser privacy settings.
  }
}
