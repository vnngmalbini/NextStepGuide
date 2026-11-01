import { useState } from 'react'
import Icon from '../ui/Icon'

/**
 * A 4:3 photo from data/careerImages.js (`photo` = the object returned by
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
  fit = 'cover',
}) {
  const [failed, setFailed] = useState(false)

  return (
    <div className={`relative aspect-[4/3] w-full overflow-hidden bg-[#eef2e9] ${className}`}>
      {photo && !failed ? (
        <img
          src={photo.src}
          srcSet={photo.srcSet}
          sizes={sizes}
          alt={decorative ? '' : photo.alt}
          width="640"
          height="480"
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} object-center`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
          <Icon name="work" className="text-[40px] text-primary/35" />
        </div>
      )}
    </div>
  )
}
