import { Link } from 'react-router-dom'
import Icon from './Icon'
import { photoSources } from './PhotoHero'

/** A tappable photo with a short frosted label, for "where do you want to go?" choices. */
export default function PhotoCard({ photo, title, text, to, icon, focus = '50% 35%', className = '' }) {
  const Tag = to ? Link : 'div'
  return (
    <Tag
      {...(to ? { to } : {})}
      className={`photo-zoom group relative isolate flex min-h-[230px] flex-col justify-end overflow-hidden rounded-3xl bg-[#dfe6d8] p-2.5 shadow-[0_10px_30px_rgba(20,35,26,0.10)] md:min-h-[300px] md:p-3 ${className}`}
    >
      <img
        {...photoSources(photo)}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        alt=""
        loading="lazy"
        decoding="async"
        style={{ objectPosition: focus }}
        className="absolute inset-0 -z-10 h-full w-full max-w-none object-cover"
      />
      <span className="glass flex min-h-[92px] items-center gap-3 rounded-[18px] px-4 py-3">
        {icon && <Icon name={icon} className="text-[26px] text-primary" />}
        <span className="min-w-0 flex-1">
          <span className="block font-headline-sm text-[17px] font-bold leading-tight text-[#14231a]">{title}</span>
          {text && <span className="mt-0.5 block text-[15px] leading-snug text-[#2f3b30]">{text}</span>}
        </span>
        {to && <Icon name="chevron_right" className="text-[24px] text-primary" />}
      </span>
    </Tag>
  )
}
