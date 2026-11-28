import { Link, useLocation } from 'react-router-dom'
import Icon from '../components/ui/Icon'

// Popular destinations, so someone who followed an old or mistyped link
// can carry on without hunting through the menu.
const SUGGESTIONS = [
  { label: 'Career Discovery quiz', to: '/career-quiz', icon: 'psychology' },
  { label: 'Scholarships', to: '/scholarships', icon: 'emoji_events' },
  { label: 'Educational Institutions', to: '/institutions', icon: 'school' },
  { label: 'Help Centre', to: '/help', icon: 'support_agent' },
]

export default function NotFound() {
  const { pathname } = useLocation()

  return (
    <section className="flex min-h-[60vh] items-center justify-center px-margin-mobile py-16 text-center">
      <div className="w-full max-w-lg">
        <div className="mx-auto mb-md flex h-16 w-16 items-center justify-center rounded-full bg-primary-container">
          <Icon name="explore_off" className="text-3xl text-on-primary-container" aria-hidden="true" />
        </div>
        <p className="font-label-md text-label-md uppercase tracking-widest text-on-surface-variant">Error 404</p>
        <h1 className="mt-2 font-headline-lg-mobile text-headline-lg-mobile text-primary md:font-headline-lg md:text-headline-lg">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-3 font-body-md text-body-md text-on-surface-variant">
          <span className="break-all font-semibold text-on-surface">{pathname}</span> doesn&apos;t exist or may have
          moved. Try one of these instead, or search the site.
        </p>

        <ul className="mt-lg grid gap-2 text-left sm:grid-cols-2">
          {SUGGESTIONS.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="pressable flex items-center gap-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-4 py-3 font-label-lg text-label-lg text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Icon name={item.icon} className="text-[20px] text-primary" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-lg flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="pressable inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-label-lg text-label-lg text-on-primary hover:shadow-lg"
          >
            <Icon name="home" className="text-[20px]" aria-hidden="true" />
            Back to Home
          </Link>
          <Link
            to="/search"
            className="pressable inline-flex items-center justify-center gap-2 rounded-xl border border-outline-variant px-6 py-3 font-label-lg text-label-lg text-[#14231a] hover:bg-surface-container"
          >
            <Icon name="search" className="text-[20px]" aria-hidden="true" />
            Search the site
          </Link>
        </div>
      </div>
    </section>
  )
}
