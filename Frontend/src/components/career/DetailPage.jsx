import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import CareerPhoto from './CareerPhoto'

/**
 * Shared shell for the career field, career and course detail pages:
 * the full-width page container, the back link, and the dark green banner
 * used on the quiz results, so the three pages read as one family.
 */
export function DetailContainer({ backTo, backLabel, children }) {
  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-lg md:px-margin-desktop">
      <Link
        to={backTo}
        className="mb-6 inline-flex items-center gap-2 font-label-md text-label-md text-on-surface-variant hover:text-primary hover:underline"
      >
        <Icon name="arrow_back" className="text-xl" aria-hidden="true" />
        Back to {backLabel}
      </Link>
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
      <section className="mb-8 overflow-hidden rounded-3xl bg-on-primary-fixed-variant text-white">
        <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:p-10">
          <div className="order-2 md:order-1">
            {eyebrow && (
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-widest text-inverse-primary">{eyebrow}</p>
            )}
            <h1 className="break-words font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg">
              {title}
            </h1>
            {children && <div className="mt-3 text-body-lg text-white/85">{children}</div>}
          </div>
          <div className="order-1 flex items-center justify-center md:order-2">
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-black/20 shadow-lg ring-1 ring-white/10">
              <CareerPhoto
                photo={photo}
                sizes="(min-width: 1024px) 416px, (min-width: 768px) 352px, 100vw"
                eager
                className="aspect-[4/3] w-full"
              />
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="relative mb-8 overflow-hidden rounded-3xl bg-on-primary-fixed-variant px-6 py-8 text-white sm:px-10 sm:py-10">
      <div className="relative z-10 max-w-3xl">
        {eyebrow && (
          <p className="mb-2 font-label-sm text-label-sm uppercase tracking-widest text-inverse-primary">{eyebrow}</p>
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
        <p className="mb-3 font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">{title}</p>
      )}
      {children}
    </div>
  )
}

export function HelpCard() {
  return (
    <div className="rounded-2xl bg-primary/10 p-5">
      <p className="mb-1 font-label-lg text-base font-semibold text-on-primary-fixed-variant">Want to talk it through?</p>
      <p className="mb-3 text-body-md text-on-surface-variant">
        Auntie DERA can help you weigh up careers, courses and next steps.
      </p>
      <Link to="/help" className="read-more-link -ml-3">
        Go to the Help Centre <Icon name="arrow_forward" className="text-base" aria-hidden="true" />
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
