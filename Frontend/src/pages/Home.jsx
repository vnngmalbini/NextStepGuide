import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/layout/PageLayout'
import Icon from '../components/ui/Icon'
import SafeImage from '../components/ui/SafeImage'
import Reveal from '../components/ui/Reveal'
import { imagekitUrl } from '../utils/imagekit'
import { getPartners } from '../services/partnerService'

// Pre-sized copies in public/images (cropped to the hero's 16:15 frame), so
// phones fetch the ~28 KB one. Keep in sync with the preload in index.html.
const HERO_WIDTHS = [640, 960, 1152]
const heroSrc = (w) => `/images/home-hero-${w}.webp`

// Impact numbers for the strip under the hero. Leave `value` empty until
// there's a real figure. Empty entries are skipped, and the whole strip
// hides when none are set, so the page never shows a made-up number.
const IMPACT_STATS = [
  { value: '', label: 'Scholarships listed' },
  { value: '', label: 'Students supported' },
  { value: '', label: 'Communities reached' },
  { value: '', label: 'Mentors & partners' },
]

// The three main services, each opened by the question a first-time visitor
// is most likely to have, so this one section also answers "where do I start?".
// There is no stand-alone schools/courses index: /forms lists the verified
// institutions (with their official admission links), and courses are shown
// per career field after the quiz.
const SERVICES = [
  {
    icon: 'explore',
    question: "I don't know which career to choose.",
    title: 'Discover Your Career',
    description: 'Explore careers that align with your interests, strengths, and aspirations.',
    cta: 'Take the Career Quiz',
    to: '/career-quiz',
  },
  {
    icon: 'account_balance',
    question: 'I want to know which school or course to choose.',
    title: 'Explore Schools & Courses',
    description:
      'Discover educational institutions, available courses, admission requirements, and possible pathways to your future career.',
    cta: 'Explore Education Options',
    to: '/institutions',
  },
  {
    icon: 'school',
    question: 'I need financial support for my education.',
    title: 'Find Scholarships',
    description: 'Explore scholarship opportunities, eligibility requirements, application deadlines, and funding information.',
    cta: 'Browse Scholarships',
    to: '/scholarships',
  },
  {
    icon: 'menu_book',
    question: 'I want to keep learning while I decide.',
    title: 'Explore Learning Opportunities',
    description: 'Find study materials, book recommendations, and listed internships or programmes you can pursue at your own pace.',
    cta: 'Browse Learning Resources',
    to: '/learning',
  },
]

const JOURNEY = [
  {
    title: 'Discover your interests and strengths',
    description: 'Answer a short set of questions about how you like to work, learn, and spend your energy.',
  },
  {
    title: 'Explore suitable careers',
    description: 'See career suggestions based on your answers, then open any that you want to understand better.',
  },
  {
    title: 'Find courses and institutions',
    description: 'Connect each career to programmes and schools that actually offer them.',
  },
  {
    title: 'Discover scholarships and learning opportunities',
    description: 'Look at funding, books, and listed programmes that may support the path you are considering.',
  },
  {
    title: 'Take the next step toward your goals',
    description: 'Compare options, talk them through, and return whenever you are ready to continue.',
  },
]

const btnBase =
  'inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-3.5 font-label-md text-label-md transition-all duration-200 ease-emphasized active:scale-95'

const h2Class = 'font-display-lg text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-[#14231a] md:text-[36px]'

function Eyebrow({ children, className = '' }) {
  return (
    <p className={`mb-3 font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary ${className}`}>
      {children}
    </p>
  )
}

export default function Home() {
  const stats = IMPACT_STATS.filter((s) => s.value)
  // Partners with a logo, added in Django admin. The "Supported by" row hides while empty.
  const [logoPartners, setLogoPartners] = useState([])

  useEffect(() => {
    let cancelled = false
    const load = () =>
      getPartners()
        .then((partners) => {
          if (!cancelled) setLogoPartners(partners.filter((p) => p.logo))
        })
        .catch(() => {})
    const idleId =
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(load, { timeout: 1500 })
        : window.setTimeout(load, 200)

    return () => {
      cancelled = true
      if (typeof window.cancelIdleCallback === 'function' && typeof idleId === 'number') {
        window.cancelIdleCallback(idleId)
      } else {
        window.clearTimeout(idleId)
      }
    }
  }, [])

  return (
    <PageLayout forcePublic>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-outline-variant/30 bg-gradient-to-b from-[#f1f4ee] to-white px-margin-mobile pb-14 pt-10 md:px-margin-desktop md:pb-20 md:pt-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 md:grid-cols-2 lg:gap-16">
          <div>
            <p className="mb-5 font-label-sm text-[11px] font-semibold uppercase tracking-[0.08em] text-primary sm:text-label-sm sm:tracking-[0.14em]">
              Career guidance <span aria-hidden="true">•</span> Education <span aria-hidden="true">•</span> Opportunities
            </p>
            <h1 className="font-display-lg text-[42px] font-extrabold leading-[1.04] tracking-[-0.03em] text-[#14231a] sm:text-[52px] lg:text-[64px] lg:leading-[1.02]">
              Where Ambition <span className="block text-primary">Meets Direction.</span>
            </h1>
            <p className="mt-6 max-w-lg font-body-lg text-[18px] leading-relaxed text-[#2b3a2f]">
              Find careers that fit your interests, then explore schools, programmes and scholarships in Ghana.
            </p>
            <p className="mt-3 max-w-lg font-body-md text-body-md text-on-surface-variant">
              Helping young people across northern Ghana access the guidance and educational opportunities they need
              to shape their futures.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link to="/career-quiz" className={`${btnBase} bg-primary text-on-primary shadow-md hover:shadow-lg`}>
                Take the career quiz
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
              <Link
                to="/institutions"
                className={`${btnBase} border border-outline-variant bg-white text-[#14231a] hover:border-primary/50 hover:bg-[#f1f4ee]`}
              >
                Find a school
              </Link>
              <Link
                to="/scholarships"
                className={`${btnBase} border border-outline-variant bg-white text-[#14231a] hover:border-primary/50 hover:bg-[#f1f4ee]`}
              >
                Find scholarships
              </Link>
              <Link
                to="/learning"
                className={`${btnBase} border border-outline-variant bg-white text-[#14231a] hover:border-primary/50 hover:bg-[#f1f4ee]`}
              >
                Explore learning resources
              </Link>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-surface-container-high shadow-[0_24px_48px_rgba(20,35,26,0.14)]">
            <SafeImage
              className="aspect-[16/15] w-full object-contain object-center"
              alt="Schoolchildren working together on a practical activity in a classroom."
              width="1152"
              height="1080"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              sizes="(min-width: 768px) 48vw, 100vw"
              srcSet={HERO_WIDTHS.map((w) => `${heroSrc(w)} ${w}w`).join(', ')}
              src={heroSrc(1152)}
            />
          </div>
        </div>
      </section>

      {/* Impact stats */}
      {stats.length > 0 && (
        <section className="px-margin-mobile pt-12 md:px-margin-desktop">
          <Reveal
            className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-outline-variant/50 bg-outline-variant/50 md:grid-cols-4"
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white p-5 md:p-6"
              >
                <p className="font-display-lg text-[28px] font-bold leading-tight text-[#14231a] md:text-[32px]">
                  {stat.value}
                </p>
                <p className="mt-1 font-label-sm text-label-sm text-on-surface-variant">{stat.label}</p>
              </div>
            ))}
          </Reveal>
        </section>
      )}

      {/* Services - doubles as "Not sure where to start?" */}
      <section className="px-margin-mobile py-16 md:px-margin-desktop md:py-20" aria-labelledby="services-title">
        <Reveal className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-2xl">
            <Eyebrow>Not sure where to start?</Eyebrow>
            <h2 id="services-title" className={h2Class}>
              Everything You Need for Your Next Step
            </h2>
            <p className="mt-3 font-body-lg text-body-lg text-on-surface-variant">
              Explore your possibilities, discover educational pathways, and find opportunities to help you move
              forward.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {SERVICES.map((service) => (
              <li key={service.title}>
                <Link
                  to={service.to}
                  className="group flex h-full flex-col rounded-2xl border border-outline-variant/60 bg-white p-6 transition-all duration-200 ease-emphasized hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_rgba(20,35,26,0.08)] md:p-7"
                >
                  <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-container text-primary">
                    <Icon name={service.icon} className="text-[24px]" />
                  </span>
                  <p className="mb-2 font-label-md text-label-md italic text-on-surface-variant">
                    &ldquo;{service.question}&rdquo;
                  </p>
                  <h3 className="mb-2 font-headline-sm text-headline-sm font-bold text-[#14231a]">{service.title}</h3>
                  <p className="mb-6 flex-1 text-[15px] leading-6 text-on-surface-variant">{service.description}</p>
                  <span className="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary">
                    {service.cta}
                    <Icon
                      name="arrow_forward"
                      className="text-[16px] transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[15px] text-on-surface-variant">
            Want to talk your options through?{' '}
            <Link to="/ai-chat" className="font-semibold text-primary underline-offset-4 hover:underline">
              Ask the AI Career Counsellor
            </Link>
          </p>
        </Reveal>
      </section>

      {/* How it works */}
      <section className="bg-[#f1f4ee] px-margin-mobile py-16 md:px-margin-desktop md:py-20" aria-labelledby="journey-title">
        <Reveal className="mx-auto max-w-7xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <Eyebrow>How it works</Eyebrow>
            <h2 id="journey-title" className={h2Class}>
              Your Next Step Starts Here
            </h2>
          </div>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {JOURNEY.map((step, i) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-outline-variant/40 bg-white p-6 lg:flex-col">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-on-primary">
                  {i + 1}
                </span>
                <div>
                  <h3 className="mb-1.5 font-headline-sm text-[18px] font-bold leading-snug text-[#14231a]">{step.title}</h3>
                  <p className="text-[15px] leading-6 text-on-surface-variant">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mx-auto mt-8 max-w-2xl text-center text-[14px] leading-6 text-on-surface-variant">
            Career suggestions are a starting point for your own research and conversations with teachers, family and
            mentors. They are not a guarantee of admission or employment.
          </p>
          <div className="mt-6 flex justify-center">
            <Link to="/career-quiz" className={`${btnBase} w-full bg-primary text-on-primary shadow-md hover:shadow-lg sm:w-auto`}>
              Discover Your Career
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Student story */}
      <section className="px-margin-mobile py-16 md:px-margin-desktop md:py-20">
        <Reveal className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-14">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl bg-secondary-container">
            <SafeImage
              className="h-full w-full object-contain p-3"
              alt="Portrait of Veronica Nakol Ngmalbini, who found her way into tech."
              loading="lazy"
              decoding="async"
              src={imagekitUrl('stories/WhatsApp_Image_2026-07-22_at_21.52.24.jpeg')}
              fallback={<Icon name="person" className="text-[96px] text-primary opacity-30" />}
            />
          </div>
          <div>
            <Eyebrow>Student stories</Eyebrow>
            <Icon name="format_quote" filled className="mb-3 text-[44px] text-primary-fixed-dim" />
            <blockquote className="font-headline-md text-[22px] font-medium leading-[1.35] text-[#14231a] md:text-[26px]">
              I didn't have much experience, but I really wanted to learn. I kept at it, even when it was hard, and
              now I work in tech.
            </blockquote>
            <div className="mt-6 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary-container font-label-md text-label-md text-primary">
                VN
              </span>
              <div>
                <p className="font-label-md text-label-md text-[#14231a]">Veronica Nakol Ngmalbini</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant">Technology & Computing Careers</p>
              </div>
            </div>
            <Link
              to="/stories"
              className="mt-6 inline-flex items-center gap-1.5 font-label-md text-label-md text-primary hover:underline"
            >
              More stories
              <Icon name="arrow_forward" className="text-[16px]" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Supported by */}
      {logoPartners.length > 0 && (
        <section className="px-margin-mobile pb-16 md:px-margin-desktop">
          <Reveal className="mx-auto max-w-7xl">
            <p className="mb-5 text-center font-label-sm text-label-sm uppercase tracking-[0.12em] text-on-surface-variant">
              Supported by
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {logoPartners.map((partner) => (
                <div
                  key={partner.id}
                  className="flex h-16 items-center justify-center rounded-xl border border-outline-variant/50 bg-white px-4"
                >
                  <SafeImage src={partner.logo} alt={partner.name} loading="lazy" className="max-h-9 max-w-full object-contain" />
                </div>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* Donate CTA */}
      <section className="px-margin-mobile pb-16 md:px-6 md:pb-20">
        <Reveal className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-8 rounded-3xl bg-[#14301f] px-6 py-10 md:flex-row md:items-center md:px-margin-desktop md:py-16">
          <div className="max-w-md">
            <h2 className="font-display-lg text-[28px] font-extrabold leading-[1.1] tracking-[-0.02em] text-white md:text-[34px]">
              Help a student discover their career.
            </h2>
            <p className="mt-3 font-body-md text-body-md text-white/75">
              Your donation pays for career guidance workshops, scholarships and internet access for students in
              rural communities across Ghana.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row md:mr-auto md:ml-12">
            <Link to="/donate" className={`${btnBase} bg-[#f2b84b] text-[#14231a] hover:bg-[#f5c665]`}>
              Donate now
            </Link>
            <Link to="/partners/apply" className={`${btnBase} border border-white/30 text-white hover:bg-white/10`}>
              Become a partner
            </Link>
          </div>
        </Reveal>
      </section>
    </PageLayout>
  )
}
