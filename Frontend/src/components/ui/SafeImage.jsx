import { useState } from 'react'

/** Full-image rendering with a stable, accessible fallback and source-aware retries. */
export default function SafeImage({ src, alt = '', fallback, className = '', onError, onLoad, ...props }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const [loadedSrc, setLoadedSrc] = useState(null)
  const imageClass = `site-image ${loadedSrc !== src ? 'image-loading' : ''} ${className}`
  if (!src || failedSrc === src) return fallback ?? (
    <span className={`${imageClass} image-unavailable`} role="img" aria-label={alt ? `${alt} (image unavailable)` : 'Image unavailable'}>Image unavailable</span>
  )
  return <img src={src} alt={alt} className={imageClass} loading="lazy" decoding="async" {...props}
    onLoad={(event) => { setLoadedSrc(src); onLoad?.(event) }}
    onError={(event) => { setFailedSrc(src); onError?.(event) }} />
}
