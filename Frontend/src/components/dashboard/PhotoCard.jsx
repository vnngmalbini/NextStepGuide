import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import { photoSources } from '../ui/PhotoHero'
import { primaryButton } from '../ui/buttonStyles'

/** A photo, a short line and one button. */
export default function PhotoCard({ photo, title, text, to, action }) {
  return (
    <section className="flex h-full flex-col overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)]">
      <div className="relative h-44 shrink-0 grow bg-[#dfe6d8] sm:h-52">
        <img {...photoSources(photo)} sizes="(min-width: 1024px) 45vw, 100vw" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full max-w-none object-cover object-[50%_30%]" />
      </div>
      <div className="p-5 sm:p-6">
        <h2 className="text-[22px] font-bold tracking-tight text-[#14231a]">{title}</h2>
        <p className="mt-1 text-[16px] text-[#4a5142]">{text}</p>
        <Link to={to} className={`${primaryButton} mt-4 max-sm:w-full`}>{action} <Icon name="arrow_forward" className="text-[20px]" /></Link>
      </div>
    </section>
  )
}
