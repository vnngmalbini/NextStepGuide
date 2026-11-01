import { Link } from 'react-router-dom'
import Icon from './Icon'

/**
 * A single, relevant follow-on action. Keep copy specific to the page.
 */
export default function NextStep({
  title = 'Your Next Step',
  description,
  to,
  href,
  action,
  secondaryTo,
  secondaryAction,
}) {
  const ActionTag = href ? 'a' : Link
  const actionProps = href
    ? { href, target: '_blank', rel: 'noopener noreferrer' }
    : { to }

  return (
    <section
      aria-labelledby="next-step-title"
      className="rounded-2xl border border-outline-variant/50 bg-[#f1f4ee] p-5 sm:p-6"
    >
      <p id="next-step-title" className="font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary">
        {title}
      </p>
      {description && (
        <p className="mt-2 max-w-2xl text-[15px] leading-6 text-[#2b3a2f]">{description}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <ActionTag
          {...actionProps}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-label-md text-label-md text-on-primary"
        >
          {action}
          <Icon name="arrow_forward" className="text-[18px]" aria-hidden="true" />
        </ActionTag>
        {secondaryTo && secondaryAction && (
          <Link
            to={secondaryTo}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-outline-variant bg-white px-4 py-2.5 font-label-md text-label-md text-[#14231a] hover:bg-white/80"
          >
            {secondaryAction}
          </Link>
        )}
      </div>
    </section>
  )
}
