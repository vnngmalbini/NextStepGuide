// The NextStepGuide logo. Images live in public/ (generated from the
// designer's artwork, with the cream background removed):
//   logo-mark.webp  - the path/arrow symbol on its own
//   logo-full.webp  - symbol + "NEXTSTEPGUIDE" + tagline, stacked
// The stacked logo's wording is too small to read at nav-bar height, so
// compact spots use the symbol with the name set as text beside it.
// Both images have dark teal wording, so place them on light surfaces;
// on dark ones, use `onDark` (white tile behind the symbol, white name).

// The name is set in two tones to match the site's headings (near-black
// "Where Ambition" + green "Meets Direction" on the home page), so the logo
// reads as part of the same design instead of a separate teal brand colour.
const NAME_TONES = {
  light: { first: 'text-[#14231a]', second: 'text-primary' },
  dark: { first: 'text-white', second: 'text-[#9cd769]' },
}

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

// Sizes step down on narrow phones: at 320px the full-size name ran into
// the header's search button. `sm:` restores the regular size from 640px.
const SIZES = {
  sm: { mark: 'h-8 w-8', text: 'text-[18px]', gap: 'gap-2' },
  md: { mark: 'h-8 w-8 sm:h-9 sm:w-9', text: 'text-[18px] sm:text-[21px]', gap: 'gap-1.5 sm:gap-2' },
  lg: { mark: 'h-10 w-10 md:h-11 md:w-11', text: 'text-[22px] md:text-[24px]', gap: 'gap-2.5' },
}

export default function BrandLogo({ size = 'md', onDark = false, className = '' }) {
  const { mark, text, gap } = SIZES[size] ?? SIZES.md
  const tones = onDark ? NAME_TONES.dark : NAME_TONES.light

  return (
    <span className={`flex min-w-0 items-center ${gap} ${className}`}>
      {onDark ? (
        <span className="flex shrink-0 items-center justify-center rounded-xl bg-white p-1">
          <BrandMark className={mark} />
        </span>
      ) : (
        <BrandMark className={mark} />
      )}
      <span className={`whitespace-nowrap font-headline-sm font-extrabold leading-none tracking-[-0.03em] ${text}`}>
        <span className={tones.first}>NextStep</span>
        <span className={tones.second}>Guide</span>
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
