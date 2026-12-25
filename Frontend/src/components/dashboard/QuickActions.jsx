import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import { photoSources } from '../ui/PhotoHero'

export default function QuickActions({ actions = [], title = 'What would you like to do?' }) {
  return (
    <section>
      <h2 className="mb-4 text-[24px] font-bold tracking-tight text-[#14231a]">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {actions.map((action) => (
          <Link key={action.to} to={action.to} className="photo-zoom group flex min-w-0 items-center overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:flex-col sm:!items-stretch">
            {action.photo && (
              <span className="block h-24 w-28 shrink-0 overflow-hidden bg-[#dfe6d8] sm:h-36 sm:w-full">
                <img {...photoSources(action.photo)} sizes="(min-width: 640px) 33vw, 112px" alt="" loading="lazy" decoding="async" className="h-full w-full max-w-none object-cover object-[50%_30%]" />
              </span>
            )}
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2 p-4 text-[17px] font-bold leading-snug text-[#14231a] group-hover:text-primary">
              {action.label} <Icon name="arrow_forward" className="shrink-0 text-[22px] text-primary" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
