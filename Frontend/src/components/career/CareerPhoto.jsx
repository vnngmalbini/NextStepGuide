import { useState } from 'react'
import Icon from '../ui/Icon'
import { Skeleton } from '../ui/Skeleton'

/**
 * A contained photo from data/careerImages.js (`photo` = the object returned by
 * photo()/careerPhoto()/fieldPhoto(), or null). Shows a neutral placeholder
 * when there is no photo for this career or the file fails to load, so the
 * card layout never jumps and never shows a broken image.
 *
 * `sizes` should describe the rendered width so phones fetch the 384px file.
 */
export default function CareerPhoto({
  photo,
  sizes = '(min-width: 640px) 320px, 100vw',
  className = '',
  eager = false,
  decorative = false,
  aspect = '4/3',
  cover = false,
}) {
  const [failedSrc, setFailedSrc] = useState(null)
  const [loadedSrc, setLoadedSrc] = useState(null)
  const aspectClass = aspect === '16/10' ? 'aspect-[16/10]' : 'aspect-[4/3]'

  return (
    <div className={`media-frame ${aspectClass} w-full ${className}`}>
      {photo && failedSrc !== photo.src && loadedSrc !== photo.src && <Skeleton className="absolute inset-0 h-full w-full" />}
      {photo && failedSrc !== photo.src ? (
        <img
          src={photo.src}
          srcSet={photo.srcSet}
          sizes={sizes}
          alt={decorative ? '' : photo.alt}
          width="640"
          height="480"
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoadedSrc(photo.src)}
          onError={() => setFailedSrc(photo.src)}
          className={cover ? 'absolute inset-0 h-full w-full max-w-none object-cover object-[50%_25%]' : 'media-frame-image'}
        />
      ) : (
        <div className="media-frame-placeholder" aria-hidden="true">
          <Icon name="work" className="text-[40px] text-primary/35" />
        </div>
      )}
    </div>
  )
}
