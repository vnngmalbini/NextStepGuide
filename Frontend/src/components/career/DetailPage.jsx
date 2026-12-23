import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import BackButton from '../ui/BackButton'

/**
 * Shared shell for the career field, career and course detail pages:
 * the full-width page container, the back link, and the dark green banner
 * used on the quiz results, so the three pages read as one family.
 */
export function DetailContainer({ backTo, backLabel, children }) {
  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <BackButton
        to={backTo}
        className="mb-3 inline-flex items-center gap-2 text-left text-[15px] font-semibold text-on-surface-variant hover:text-primary hover:underline"
      >
        Back to {backLabel}
      </BackButton>
      {children}
    </div>
  )
}

export function DetailStatus({ children }) {
  return <p className="py-20 text-center text-body-lg text-on-surface-variant">{children}</p>
}

// `photo` (from data/careerImages.js) replaces the decorative icon with a
// picture of someone doing this work; pages without one keep the icon.
export function DetailBanner({ eyebrow, title, children, icon, photo }) {
  if (photo) {
    return (
      <section className="relative isolate mb-8 flex min-h-[380px] flex-col justify-end overflow-hidden rounded-3xl bg-[#dfe6d8] p-3 pt-[190px] md:min-h-[400px] md:justify-center md:p-8 lg:p-10">
        <img src={photo.src.replace('-640.webp', '-384.webp')} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full max-w-none scale-125 object-cover blur-2xl" />
        <img
          src={photo.src}
          srcSet={photo.srcSet}
          sizes="(min-width: 768px) 60vw, 100vw"
          alt={photo.alt}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 -z-10 h-[320px] w-full max-w-none object-cover object-[50%_25%] [mask-image:linear-gradient(to_top,transparent,black_35%)] md:left-auto md:h-full md:w-[62%] md:[mask-image:linear-gradient(to_right,transparent,black_30%)]"
        />
        <div className="glass w-full rounded-[22px] p-5 md:max-w-[480px] md:p-8">
          <h1 className="break-words font-headline-lg text-[clamp(28px,8vw,36px)] font-bold leading-[1.1] tracking-[-0.025em] text-[#14231a] md:text-[clamp(34px,3.6vw,46px)]">{title}</h1>
          {children && <div className="mt-2.5 text-[16px] leading-[1.5] text-[#2f3b30] max-md:line-clamp-4 md:mt-4 md:text-[17px]">{children}</div>}
        </div>
      </section>
    )
  }

  return (
    <section className="relative mb-8 overflow-hidden rounded-3xl bg-on-primary-fixed-variant px-6 py-8 text-white sm:px-10 sm:py-10">
      <div className="relative z-10 max-w-3xl">
        {eyebrow && (
          <p className="mb-2 font-label-sm text-caption uppercase tracking-widest text-inverse-primary">{eyebrow}</p>
        )}
        <h1 className="break-words font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg">
          {title}
        </h1>
        {children && <div className="mt-3 text-body-lg text-white/85">{children}</div>}
      </div>
      {icon && (
        <div
          className="pointer-events-none absolute right-10 top-1/2 hidden h-36 w-36 -translate-y-1/2 items-center justify-center rounded-full bg-white/5 lg:flex"
          aria-hidden="true"
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10">
            <Icon name={icon} className="text-4xl text-inverse-primary" />
          </div>
        </div>
      )}
    </section>
  )
}

// Two columns on wide screens: main content plus a narrow sidebar.
export function DetailColumns({ children, aside }) {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-8">{children}</div>
      <aside className="space-y-4 lg:sticky lg:top-24">{aside}</aside>
    </div>
  )
}

export function DetailSection({ icon, title, children }) {
  return (
    <section className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5 sm:p-7">
      <h2 className="mb-4 flex items-center gap-2 font-headline-sm text-headline-sm text-on-surface">
        {icon && <Icon name={icon} className="text-2xl text-primary" aria-hidden="true" />}
        {title}
      </h2>
      {children}
    </section>
  )
}

export function SideCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5">
      {title && (
        <p className="mb-3 font-label-sm text-caption uppercase tracking-wide text-on-surface-variant">{title}</p>
      )}
      {children}
    </div>
  )
}

export function HelpCard() {
  return (
    <div className="rounded-2xl bg-primary/10 p-5">
      <p className="mb-1 font-label-lg text-base font-semibold text-on-primary-fixed-variant">Need help?</p>
      <p className="mb-3 text-body-md text-on-surface-variant">
        A real person can help you choose.
      </p>
      <Link to="/help" className="read-more-link -ml-3">
        Get help <Icon name="arrow_forward" className="text-base" aria-hidden="true" />
      </Link>
    </div>
  )
}

// Clickable row used for "courses that lead here" / "careers this leads to".
export function LinkRow({ to, title, subtitle }) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5"
      >
        <div className="min-w-0 flex-1">
          <p className="break-words font-label-lg text-base text-on-surface group-hover:text-primary">{title}</p>
          {subtitle && <p className="mt-0.5 line-clamp-2 text-body-md text-on-surface-variant">{subtitle}</p>}
        </div>
        <Icon name="chevron_right" className="shrink-0 text-xl text-on-surface-variant" aria-hidden="true" />
      </Link>
    </li>
  )
}

export const LINK_LIST =
  'divide-y divide-outline-variant/40 overflow-hidden rounded-xl border border-outline-variant/40'
