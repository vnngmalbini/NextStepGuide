import SafeImage from '../ui/SafeImage'

export default function InstitutionLogo({ src, large = false }) {
  const size = large ? 'h-24 w-24 p-2.5 sm:h-28 sm:w-28' : 'h-14 w-14 p-1.5'
  const fallback = (
    <span aria-hidden="true" className={`material-symbols-outlined text-outline ${large ? 'text-4xl' : 'text-2xl'}`}>
      school
    </span>
  )
  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-outline-variant/60 bg-[#f6f8f3] ${size}`}>
      <SafeImage src={src} alt="" fallback={fallback} className="h-full w-full object-contain" />
    </div>
  )
}
