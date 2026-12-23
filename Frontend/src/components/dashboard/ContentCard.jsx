import Icon from '../ui/Icon'
import { photoSources } from '../ui/PhotoHero'

// A photo for each kind of listing, chosen from words in its title and tag.
const TOPIC_PHOTOS = [
  [/cod|program|web|comput|digital|software|data|tech|ict|ai\b/i, 'computer-class'],
  [/scien|math|physic|chem|biolog|stem|robot/i, 'students-robotics'],
  [/book|read|librar|writ|english|literac/i, 'bookshop'],
  [/business|entrepre|market|financ|money/i, 'market-woman'],
  [/farm|agric/i, 'young-farmer'],
  [/health|nurs|medic/i, 'nurse-care'],
  [/intern|fellow|job|career|work/i, 'office-woman-laptop'],
  [/compet|award|speak|leader|debate/i, 'woman-speaker'],
  [/volunt|commun|exchange|camp/i, 'agric-team'],
]
const SPARE = ['women-laptop', 'student-laptop', 'mentor-laptop', 'lab-students']

function topicPhoto(...words) {
  const text = words.filter(Boolean).join(' ')
  const match = TOPIC_PHOTOS.find(([pattern]) => pattern.test(text))
  return match ? match[1] : SPARE[[...text].reduce((n, c) => n + c.charCodeAt(0), 0) % SPARE.length]
}

export default function ContentCard({ showPhoto = true, icon = 'person', title, subtitle, description, tag, actionLabel = 'View details', url, onAction }) {
  const action =
    'pressable mt-auto inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-[16px] font-semibold text-white hover:bg-[#2b5400]'
  return (
    <article className="photo-zoom flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)]">
      <div className="relative h-40 overflow-hidden bg-[#dfe6d8]">
        {showPhoto ? <img {...photoSources(topicPhoto(title, tag, subtitle))} sizes="(min-width: 1024px) 33vw, 100vw" alt="" loading="lazy" decoding="async" className="h-full w-full max-w-none object-cover object-[50%_35%]" /> : (
          <span className="flex h-full items-center justify-center"><Icon name={icon} className="text-[64px] text-primary" /></span>
        )}
        {tag && <span className="glass absolute bottom-3 left-3 rounded-full px-3 py-1 text-caption font-semibold text-[#14231a]">{tag}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="line-clamp-2 break-words font-headline-md text-[20px] font-bold leading-snug text-[#14231a]">{title}</h3>
        {subtitle && <p className="line-clamp-1 text-[15px] text-on-surface-variant">{subtitle}</p>}
        {description && <p className="mb-3 line-clamp-2 text-[16px] leading-relaxed text-on-surface-variant">{description}</p>}
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className={action}>
            {actionLabel} <Icon name="open_in_new" className="text-[20px]" />
          </a>
        ) : onAction ? (
          <button type="button" onClick={onAction} className={action}>
            {actionLabel} <Icon name="arrow_forward" className="text-[20px]" />
          </button>
        ) : (
          <p className="mt-auto text-[15px] text-on-surface-variant">Link not available yet</p>
        )}
      </div>
    </article>
  )
}
