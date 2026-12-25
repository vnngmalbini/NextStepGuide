import SafeImage from './SafeImage'

const SIZES = { sm: 'h-9 w-9 text-[14px]', md: 'h-11 w-11 text-[16px]' }

function initials(name) {
  return (name || '?').trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
}

/** A person's photo, or their initials when there isn't one. */
export default function Avatar({ name, src, size = 'md' }) {
  if (src) return <SafeImage src={src} alt="" loading="lazy" decoding="async" className={`${SIZES[size]} shrink-0 rounded-full bg-[#eef2e9] object-cover`} />
  return <span aria-hidden="true" className={`${SIZES[size]} flex shrink-0 items-center justify-center rounded-full bg-[#e3f0d6] font-bold text-[#234708]`}>{initials(name)}</span>
}
