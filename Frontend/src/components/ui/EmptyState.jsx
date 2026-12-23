import { photoSources } from './PhotoHero'

/** Shown when a list has nothing in it: a photo, a plain sentence and a way forward. */
export default function EmptyState({ photo = 'step-discover', title, text, children, className = '' }) {
  return (
    <div className={`overflow-hidden rounded-3xl border border-outline-variant/60 bg-white sm:flex sm:items-center ${className}`}>
      <img {...photoSources(photo)} sizes="(min-width: 640px) 320px, 100vw" alt="" loading="lazy" className="h-48 w-full max-w-none object-cover object-[50%_35%] sm:h-64 sm:w-2/5" />
      <div className="p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[#14231a]">{title}</h2>
        {text && <p className="mt-2 text-[16px] leading-relaxed text-on-surface-variant">{text}</p>}
        {children && <div className="mt-4 flex flex-wrap gap-3">{children}</div>}
      </div>
    </div>
  )
}
