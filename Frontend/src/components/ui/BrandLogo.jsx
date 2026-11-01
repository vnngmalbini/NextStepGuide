// The NextStepGuide logo. Images live in public/ (generated from the
// designer's artwork, with the cream background removed):
//   logo-mark.webp  - the path/arrow symbol on its own
//   logo-full.webp  - symbol + "NEXTSTEPGUIDE" + tagline, stacked
// The stacked logo's wording is too small to read at nav-bar height, so
// compact spots use the symbol with the name set as text beside it.
// Both images have dark teal wording, so place them on light surfaces;
// on dark ones, use `onDark` (white tile behind the symbol, white name).

const NAME_COLOR = 'text-[#114f64]' // sampled from the logo's wordmark

export function BrandMark({ className = 'h-9 w-9', alt = '' }) {
  return (
    <img
      src="/logo-mark.webp"
      alt={alt}
      width="160"
      height="160"
      decoding="async"
      className={`shrink-0 object-contain ${className}`}
    />
  )
}

export default function BrandLogo({ size = 'md', onDark = false, className = '' }) {
  const markSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9'
  const textSize = size === 'sm' ? 'text-[19px]' : size === 'lg' ? 'text-[24px]' : 'text-[21px]'

  return (
    <span className={`flex min-w-0 items-center gap-2 ${className}`}>
      {onDark ? (
        <span className="flex shrink-0 items-center justify-center rounded-xl bg-white p-1">
          <BrandMark className={markSize} />
        </span>
      ) : (
        <BrandMark className={markSize} />
      )}
      <span
        className={`truncate font-headline-sm font-extrabold tracking-tight ${textSize} ${
          onDark ? 'text-white' : NAME_COLOR
        }`}
      >
        NextStepGuide
      </span>
    </span>
  )
}

export function BrandLogoFull({ className = 'w-52' }) {
  return (
    <img
      src="/logo-full.webp"
      alt="NextStepGuide - Where Ambition Meets Direction"
      width="480"
      height="344"
      loading="lazy"
      decoding="async"
      className={`h-auto ${className}`}
    />
  )
}
