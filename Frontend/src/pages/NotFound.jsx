import { photoSources } from '../components/ui/PhotoHero'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'

// Popular destinations, so someone who followed an old or mistyped link
// can carry on without hunting through the menu.
const SUGGESTIONS = [
  { label: 'Find my career', to: '/career-quiz', icon: 'psychology' },
  { label: 'Scholarships', to: '/scholarships', icon: 'emoji_events' },
  { label: 'Schools', to: '/institutions', icon: 'school' },
  { label: 'Get help', to: '/help', icon: 'support_agent' },
]

export default function NotFound() {
  return (
    <section className="flex min-h-[60vh] items-center justify-center px-margin-mobile py-16 text-center">
      <div className="w-full max-w-lg">
        <img {...photoSources('step-next')} sizes="512px" alt="" className="h-52 w-full max-w-none rounded-3xl object-cover object-[50%_25%]" />
        <h1 className="mt-6 text-[32px] font-bold leading-tight text-[#14231a] md:text-[40px]">This page is not here</h1>
        <p className="mt-2 text-[17px] text-on-surface-variant">Don’t worry. Where do you want to go?</p>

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
