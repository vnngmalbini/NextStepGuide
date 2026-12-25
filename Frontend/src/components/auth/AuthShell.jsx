import { Link } from 'react-router-dom'
import BrandLogo from '../ui/BrandLogo'
import Icon from '../ui/Icon'
import { photoSources } from '../ui/PhotoHero'

/**
 * Layout for log in, sign up and the pages around them.
 * Phones: a photo across the top with the form on a sheet over its lower edge.
 * Tablets and up: a tall photo beside the form, which stays put while a long form scrolls.
 */
export default function AuthShell({ photo, focus = '50% 35%', caption, title, subtitle, step, steps, onBack, wide = false, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#14231a] md:flex-row md:bg-surface">
      <aside className="relative isolate h-[212px] shrink-0 overflow-hidden md:sticky md:top-0 md:h-[100dvh] md:w-[44%] md:p-4 lg:w-1/2">
        <div className="absolute inset-0 -z-10 md:inset-4 md:overflow-hidden md:rounded-[30px]">
          <img {...photoSources(photo)} sizes="(min-width: 768px) 50vw, 100vw" alt="" decoding="async" fetchPriority="high" style={{ objectPosition: focus }} className="h-full w-full max-w-none object-cover" />
          <span aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-t from-[#0f1b0c]/60 via-transparent to-transparent md:block" />
        </div>
        <div className="flex h-full flex-col justify-between p-4 md:p-6 lg:p-8">
          <Link to="/" aria-label="NextStepGuide home" className="glass flex w-fit items-center rounded-2xl px-3.5 py-2">
            <BrandLogo size="md" />
          </Link>
          {caption && <p className="hidden max-w-[12ch] font-headline-lg text-[40px] font-bold leading-[1.05] tracking-[-0.025em] text-white md:block lg:text-[52px]">{caption}</p>}
        </div>
      </aside>

      <main className="relative z-10 -mt-7 flex flex-1 flex-col rounded-t-[30px] bg-white px-5 pb-12 pt-7 sm:px-8 md:mt-0 md:justify-center md:rounded-none md:bg-transparent md:px-8 md:py-12">
        <div className={`mx-auto w-full ${wide ? 'max-w-[560px]' : 'max-w-[440px]'}`}>
          {onBack && (
            <button type="button" onClick={onBack} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[16px] font-semibold text-primary hover:bg-[#e8f2de]">
              <Icon name="arrow_back" className="text-[20px]" /> Back
            </button>
          )}
          {steps && (
            <ol className="mb-6 grid grid-cols-2 gap-3" aria-label={`Step ${step} of ${steps.length}`}>
              {steps.map((name, index) => {
                const reached = index + 1 <= step
                return (
                  <li key={name} aria-current={index + 1 === step ? 'step' : undefined}>
                    <span aria-hidden="true" className={`block h-1.5 rounded-full ${reached ? 'bg-primary' : 'bg-[#dfe3d6]'}`} />
                    <span className={`mt-2 block text-[15px] ${index + 1 === step ? 'font-bold text-[#14231a]' : 'text-[#4a5142]'}`}>{index + 1}. {name}</span>
                  </li>
                )
              })}
            </ol>
          )}
          <h1 className="font-headline-lg text-[32px] font-bold leading-[1.1] tracking-[-0.025em] md:text-[40px]">{title}</h1>
          {subtitle && <p className="mt-2 text-[17px] leading-relaxed text-[#4a5142]">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  )
}
