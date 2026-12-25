import { PHOTO_ALT } from '../../data/careerImages'

// Larger copies (public/images/heroes) exist for these. Same photos and credits
// as their small versions in images/careers. The rest use the small files.
const LARGE = {
  'agric-team': 1280, bookshop: 1280, 'computer-class': 1280, 'lab-students': 960, 'mentor-laptop': 1280,
  'teacher-outdoor': 1280, 'woman-speaker': 1280, 'women-laptop': 1280,
  'library-study': 1280, 'students-uniform': 1280, 'study-friends': 1280,
}
const STEP_PHOTOS = ['step-careers', 'step-discover', 'step-institutions', 'step-next', 'step-scholarships']

export function photoSources(slug) {
  if (LARGE[slug]) {
    const widths = [640, 960, 1280].filter((w) => w <= LARGE[slug])
    return { src: `/images/heroes/${slug}-960.webp`, srcSet: widths.map((w) => `/images/heroes/${slug}-${w}.webp ${w}w`).join(', ') }
  }
  const widths = STEP_PHOTOS.includes(slug) ? [384, 640, 960] : [384, 640]
  return { src: `/images/careers/${slug}-640.webp`, srcSet: widths.map((w) => `/images/careers/${slug}-${w}.webp ${w}w`).join(', ') }
}

/**
 * The top of a page: one clear photo of what the page is for, with a frosted
 * glass card holding a short title, one line, and the page's main action.
 *
 * Phones: the photo fills the frame and the card sits at the bottom of it.
 * Tablets and up: the card sits on the left, over a soft copy of the photo, and
 * the sharp photo fills the right, so faces are never covered.
 * `stacked` keeps the phone layout at every size, for use in a narrow column.
 * `inPage` is for a banner lower down a page: smaller heading level, photo loads later.
 * `focus` is the CSS object-position that keeps the subject in view.
 */
export default function PhotoHero({ stacked = false, inPage = false, photo, alt, title, text, focus = '50% 40%', children, className = '' }) {
  const image = photoSources(photo)
  const Title = inPage ? 'h2' : 'h1'
  const Tag = inPage ? 'div' : 'header'
  const loading = inPage ? { loading: 'lazy' } : { fetchPriority: 'high' }
  return (
    <Tag className={`relative isolate flex min-h-[380px] flex-col justify-end overflow-hidden rounded-3xl bg-[#dfe6d8] p-3 pt-[190px] ${stacked ? '' : 'md:min-h-[400px] md:justify-center md:p-8 md:pt-8 lg:min-h-[440px] lg:p-10'} ${className}`}>
      <img src={`/images/careers/${photo}-384.webp`} alt="" aria-hidden="true" loading={inPage ? 'lazy' : undefined} className="absolute inset-0 -z-20 h-full w-full max-w-none scale-125 object-cover blur-2xl" />
      <img
        {...image}
        sizes="(min-width: 768px) 65vw, 100vw"
        alt={alt ?? PHOTO_ALT[photo] ?? ''}
        {...loading}
        decoding="async"
        style={{ objectPosition: focus }}
        className={`absolute inset-0 -z-10 w-full max-w-none object-cover ${
          stacked
            ? 'h-full'
            : 'h-[320px] [mask-image:linear-gradient(to_top,transparent,black_35%)] md:left-auto md:h-full md:w-[66%] md:[mask-image:linear-gradient(to_right,transparent,black_30%)]'
        }`}
      />
      <div className="glass w-full rounded-[22px] p-5 md:max-w-[460px] md:p-8">
        <Title className="break-words font-display-lg text-[clamp(28px,8.2vw,36px)] font-bold leading-[1.08] tracking-[-0.025em] text-[#14231a] md:text-[clamp(36px,4vw,52px)]">
          {title}
        </Title>
        {text && <p className="mt-2.5 text-[16px] leading-[1.5] text-[#2f3b30] md:mt-4 md:text-[18px]">{text}</p>}
        {children && <div className="mt-4 flex flex-wrap gap-2.5 max-sm:[&>*]:grow md:mt-6 md:gap-3">{children}</div>}
      </div>
    </Tag>
  )
}
