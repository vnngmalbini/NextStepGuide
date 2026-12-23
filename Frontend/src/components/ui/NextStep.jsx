import { Link } from 'react-router-dom'
import Icon from './Icon'
import { primaryButton, secondaryButton } from './buttonStyles'
import { photoSources } from './PhotoHero'

/** A single, relevant follow-on action. Keep the sentence short and specific to the page. */
export default function NextStep({ title = 'What next?', description, to, href, action, secondaryTo, secondaryAction, photo = 'step-next' }) {
  const ActionTag = href ? 'a' : Link
  const actionProps = href ? { href, target: '_blank', rel: 'noopener noreferrer' } : { to }

  return (
    <section aria-labelledby="next-step-title" className="overflow-hidden rounded-3xl border border-outline-variant/50 bg-[#f1f4ee] md:flex md:items-stretch">
      <img {...photoSources(photo)} sizes="(min-width: 768px) 320px, 100vw" alt="" loading="lazy" className="h-36 w-full max-w-none object-cover object-[50%_30%] md:h-auto md:w-1/3" />
      <div className="p-5 md:p-8">
        <h2 id="next-step-title" className="font-headline-md text-[22px] font-bold text-[#14231a]">{title}</h2>
        {description && <p className="mt-2 max-w-xl text-[16px] leading-relaxed text-[#2b3a2f]">{description}</p>}
        <div className="mt-5 flex flex-wrap gap-2.5 max-sm:[&>*]:grow sm:gap-3">
          <ActionTag {...actionProps} className={primaryButton}>
            {action}
            <Icon name="arrow_forward" className="text-[20px]" />
          </ActionTag>
          {secondaryTo && secondaryAction && <Link to={secondaryTo} className={secondaryButton}>{secondaryAction}</Link>}
        </div>
      </div>
    </section>
  )
}
