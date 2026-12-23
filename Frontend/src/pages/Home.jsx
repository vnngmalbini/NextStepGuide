import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/layout/PageLayout'
import Icon from '../components/ui/Icon'
import SafeImage from '../components/ui/SafeImage'
import Reveal from '../components/ui/Reveal'
import PhotoHero, { photoSources } from '../components/ui/PhotoHero'
import { primaryButton } from '../components/ui/buttonStyles'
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

// The four places a first-time visitor is most likely to want, as photo cards.
const SERVICES = [
  { photo: 'students-robotics', focus: '45% 30%', title: 'Find my career', text: 'Answer easy questions.', to: '/career-quiz' },
  { photo: 'step-institutions', focus: '60% 40%', title: 'Find a school', text: 'See schools and courses.', to: '/institutions' },
  { photo: 'step-scholarships', focus: '68% 30%', title: 'Get money for school', text: 'See open scholarships.', to: '/scholarships' },
  { photo: 'women-laptop', focus: '60% 35%', title: 'Learn for free', text: 'Lessons and books.', to: '/learning' },
]

const JOURNEY = [
  {
    title: 'Tell us what you like',
    description: 'Answer easy questions.',
    image: 'step-discover',
    imageAlt: 'A boy concentrating as he writes his answers on a sheet of paper.',
    focus: '!object-[47%_50%]',
  },
  {
    title: 'See jobs that fit you',
    description: 'Tap a job to learn more.',
    image: 'step-careers',
    imageAlt: 'A young scientist at work in a laboratory, one of many careers to explore.',
    focus: '!object-[50%_30%]',
  },
  {
    title: 'Find a school',
    description: 'See who teaches it.',
    image: 'lab-students',
    imageAlt: 'Students working together in a school laboratory.',
    focus: '!object-[45%_40%]',
  },
  {
    title: 'Find money to study',
    description: 'Look for a scholarship.',
    image: 'student-laptop',
    imageAlt: 'A student working on a laptop.',
    focus: '!object-[45%_30%]',
  },
  {
    title: 'Talk to someone',
    description: 'Ask a counsellor.',
    image: 'step-next',
    imageAlt: 'A mentor talking through options with a young man across a desk.',
    focus: '!object-[35%_40%]',
  },
]

const btnBase =
  'inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-[16px] font-semibold pressable'

const h2Class = 'font-display-lg text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-[#14231a] md:text-[36px]'

function Eyebrow({ children, className = '' }) {
  return (
    <p className={`mb-3 font-label-sm text-caption uppercase tracking-[0.12em] text-primary ${className}`}>
      {children}
    </p>
  )
}

/**
 * The five "How it works" steps as photo cards: each picture shows what the
 * step is about, with the words on a frosted glass label.
 *
 * Below md (phones) the cards are a swipeable carousel. Each card snaps into
 * place and the next one peeks in from the edge so it's clear there's more;
 * the card in focus sits forward and the others recede slightly. Dots
 * underneath show the current step and jump to any step. From md up it's a
 * grid: two per row, then 3 + 2 at lg, and five across from xl.
 */
function JourneySteps() {
  const trackRef = useRef(null)
  const [active, setActive] = useState(0)

  // Work out which card is most in view from the scroll position.
  function handleScroll() {
    const track = trackRef.current
    if (!track) return
    const cards = [...track.children]
    const left = track.scrollLeft
    let nearest = 0
    cards.forEach((card, i) => {
      if (Math.abs(card.offsetLeft - track.offsetLeft - left) < Math.abs(cards[nearest].offsetLeft - track.offsetLeft - left)) nearest = i
    })
    setActive(nearest)
  }

  function goTo(index) {
    const track = trackRef.current
    const card = track?.children[index]
    if (!card) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <>
      <ol
        ref={trackRef}
        onScroll={handleScroll}
        aria-label="Steps, swipe to see all five"
        className="-mx-margin-mobile flex snap-x snap-mandatory scroll-px-margin-mobile gap-4 overflow-x-auto overscroll-x-contain px-margin-mobile pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-6 xl:grid-cols-5"
      >
        {JOURNEY.map((step, i) => (
          <li
            key={step.title}
            aria-label={`Step ${i + 1} of ${JOURNEY.length}`}
            className={`group relative isolate flex min-h-[300px] w-[84%] shrink-0 snap-start flex-col overflow-hidden rounded-3xl bg-[#dfe6d8] p-3 shadow-[0_10px_30px_rgba(20,35,26,0.12)] transition-[transform,opacity] duration-300 ease-out-soft max-md:origin-left ${
              active === i ? 'max-md:scale-100 max-md:opacity-100' : 'max-md:scale-[0.95] max-md:opacity-75'
            } sm:w-[62%] md:w-auto md:min-h-[340px] lg:col-span-2 xl:col-span-1 xl:min-h-[400px] ${
              i === 3 ? 'lg:col-start-2 xl:col-start-auto' : ''
            } ${i === 4 ? 'md:col-span-2 lg:col-span-2 xl:col-span-1' : ''}`}
          >
            <SafeImage
              className={`absolute inset-0 -z-20 h-full w-full !max-w-none !object-cover ${step.focus} transition-transform duration-700 ease-out-soft [@media(hover:hover)]:group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:[@media(hover:hover)]:group-hover:scale-100`}
              alt={step.imageAlt}
              fallback={<span />}
              loading="lazy"
              decoding="async"
              width="640"
              height="427"
              sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 85vw"
              {...photoSources(step.image)}
            />
            <span className="m-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-[18px] font-semibold text-on-primary shadow-md ring-2 ring-white/80">
              {i + 1}
            </span>
            <div className="glass mt-auto flex min-h-[84px] flex-col justify-center rounded-[18px] px-4 py-3">
              <h3 className="font-headline-sm text-[18px] font-bold leading-snug text-[#14231a]">{step.title}</h3>
              <p className="mt-0.5 text-[15px] leading-snug text-[#2f3b30]">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* Step dots, phones only. Each is a 44px target even though the
          visible dot is small. */}
      <div className="mt-2 flex items-center justify-center md:hidden">
        {JOURNEY.map((step, i) => (
          <button
            key={step.title}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Go to step ${i + 1}: ${step.title}`}
            aria-current={active === i ? 'step' : undefined}
            className="pressable flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span
              className={`block h-2 rounded-full transition-all duration-300 motion-reduce:transition-none ${
                active === i ? 'w-6 bg-primary' : 'w-2 bg-[#14231a]/25'
              }`}
            />
          </button>
        ))}
      </div>
    </>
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
      {/* Hero. Phones/tablets: the classroom photo fills the section behind a
          dark green tint. Laptops and up: the photo only fills the right part
          and fades into a solid green panel behind the text. The photo's
          largest version is 1152px wide, so stretching it edge to edge on a
          wide screen made it visibly soft; this keeps it near its real size
          and gives the text a calm, high-contrast background. */}
      <section className="relative isolate overflow-hidden border-b border-outline-variant/30 bg-[#14231a] px-margin-mobile pb-10 pt-8 sm:pb-16 sm:pt-14 md:px-margin-desktop md:pb-24 md:pt-20 lg:flex lg:min-h-[560px] lg:items-center lg:py-20 xl:min-h-[620px]">
        <div className="absolute inset-y-0 left-0 right-0 -z-20 lg:left-auto lg:w-[60%] xl:w-[56%]" aria-hidden="true">
          <SafeImage
            className="h-full w-full !max-w-none !object-cover object-center"
            alt=""
            fallback={<span />}
            width="1152"
            height="1080"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            sizes="(min-width: 1024px) 60vw, 100vw"
            srcSet={HERO_WIDTHS.map((w) => `${heroSrc(w)} ${w}w`).join(', ')}
            src={heroSrc(1152)}
          />
          {/* Tint over the photo: even on small screens; on large screens a
              fade from the solid panel colour on the photo's left edge. */}
          <div className="absolute inset-0 max-md:bg-gradient-to-b max-md:from-[#0f1b0c]/50 max-md:to-[#0f1b0c]/80 md:bg-gradient-to-r md:from-[#0f1b0c]/90 md:via-[#0f1b0c]/65 md:to-[#0f1b0c]/30 lg:from-[#14231a] lg:via-[#14231a]/35 lg:to-[#14231a]/5" />
        </div>

        <div className="mx-auto w-full max-w-7xl">
          <div className="max-w-2xl lg:max-w-[560px] xl:max-w-[600px]">
            <p className="mb-3 font-label-sm text-[12px] font-semibold uppercase tracking-[0.01em] text-[#b7f481] sm:mb-5 sm:text-[13px] sm:tracking-[0.12em]">
              Career guidance <span aria-hidden="true">•</span> Education <span aria-hidden="true">•</span> Opportunities
            </p>
            {/* Scales with the screen so it stays on two lines on phones. */}
            <h1 className="font-display-lg text-[clamp(30px,9.4vw,42px)] font-extrabold leading-[1.05] tracking-[-0.03em] text-white sm:text-[52px] lg:text-[58px] lg:leading-[1.02] xl:text-[64px]">
              <span className="whitespace-nowrap">Where Ambition</span> <span className="block whitespace-nowrap text-[#9cd769]">Meets Direction.</span>
            </h1>
            <p className="mt-4 max-w-lg font-body-lg text-[16px] leading-relaxed text-white/90 sm:mt-6 sm:text-[18px]">
              Find a career, a school and money to study.
            </p>
            {/* Phones: the quiz is the one main action, full width; the two
                secondary actions sit side by side underneath, lighter and
                shorter, so the stack reads as "do this, or one of these". */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:flex sm:flex-row sm:flex-wrap">
              <Link to="/career-quiz" className={`${btnBase} col-span-2 bg-primary text-on-primary shadow-md hover:shadow-lg`}>
                Find my career
                <Icon name="arrow_forward" className="text-[24px]" />
              </Link>
              {[
                { to: '/institutions', label: 'Find a school', short: 'Schools', icon: 'school' },
                { to: '/scholarships', label: 'Find scholarships', short: 'Scholarships', icon: 'emoji_events' },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-label={link.label}
                  className={`${btnBase} gap-1.5 border border-white/50 bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-xl backdrop-saturate-150 hover:border-white/80 hover:bg-white/30 max-sm:min-h-12 max-sm:px-2 max-sm:text-[15px]`}
                >
                  <Icon name={link.icon} className="text-[24px] text-[#b7f481]" aria-hidden="true" />
                  <span className="sm:hidden">{link.short}</span>
                  <span className="hidden sm:inline">{link.label}</span>
                </Link>
              ))}
            </div>
            <Link
              to="/learning"
              className="pressable mt-4 inline-flex items-center gap-1.5 font-label-md text-label-md text-white/85 underline-offset-4 hover:text-white hover:underline sm:mt-5"
            >
              Or learn for free
              <Icon name="arrow_forward" className="text-[16px]" aria-hidden="true" />
            </Link>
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
                <p className="mt-1 font-label-sm text-caption text-on-surface-variant">{stat.label}</p>
              </div>
            ))}
          </Reveal>
        </section>
      )}

      {/* Services - doubles as "Not sure where to start?" */}
      <section className="px-margin-mobile py-12 md:px-margin-desktop md:py-20" aria-labelledby="services-title">
        <Reveal className="mx-auto max-w-7xl">
          <div className="mb-6 max-w-2xl md:mb-10">
            <Eyebrow>Not sure where to start?</Eyebrow>
            <h2 id="services-title" className={h2Class}>
              What do you want to do?
            </h2>
          </div>
          <ul className="grid auto-rows-fr grid-cols-2 gap-3 md:gap-5 xl:grid-cols-4">
            {SERVICES.map((service) => (
              <li key={service.to}>
                <Link
                  to={service.to}
                  className="photo-zoom pressable group relative isolate flex h-full min-h-[230px] flex-col justify-end overflow-hidden rounded-3xl bg-[#dfe6d8] p-2 shadow-[0_10px_30px_rgba(20,35,26,0.12)] md:min-h-[320px] md:p-3 xl:min-h-[380px]"
                >
                  <img
                    {...photoSources(service.photo)}
                    sizes="(min-width: 1280px) 25vw, 50vw"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: service.focus }}
                    className="absolute inset-0 -z-10 h-full w-full max-w-none object-cover"
                  />
                  <span className="glass flex h-[72px] items-center gap-2 rounded-[18px] px-3 md:h-[84px] md:px-4">
                    <span className="min-w-0 flex-1">
                      <span className="block font-headline-sm text-[clamp(15px,4.6vw,18px)] font-bold leading-tight text-[#14231a] md:text-[20px]">{service.title}</span>
                      <span className="mt-0.5 hidden text-[15px] leading-snug text-[#2f3b30] md:block">{service.text}</span>
                    </span>
                    <Icon name="arrow_forward" className="hidden text-[22px] text-primary min-[380px]:block" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[16px] text-on-surface-variant">
            Need to talk?{' '}
            <Link to="/ai-chat" className="font-semibold text-primary underline-offset-4 hover:underline">
              Talk to a counsellor
            </Link>
          </p>
        </Reveal>
      </section>

      {/* How it works */}
      <section className="bg-[#f1f4ee] px-margin-mobile py-12 md:px-margin-desktop md:py-20" aria-labelledby="journey-title">
        <Reveal className="mx-auto max-w-7xl">
          <div className="mx-auto mb-6 max-w-2xl text-center md:mb-10">
            <Eyebrow>How it works</Eyebrow>
            <h2 id="journey-title" className={h2Class}>
              Five easy steps
            </h2>
          </div>
          <JourneySteps />
          <p className="mx-auto mt-8 max-w-2xl text-center text-[15px] leading-6 text-on-surface-variant">
            These are ideas, not a promise of admission or a job.
          </p>
          <div className="mt-6 flex justify-center">
            <Link to="/career-quiz" className={`${btnBase} w-full bg-primary text-on-primary shadow-md hover:shadow-lg sm:w-auto`}>
              Start now
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Student story */}
      <section className="px-margin-mobile py-12 md:px-margin-desktop md:py-16">
        <Reveal className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-6 rounded-3xl border border-outline-variant/50 bg-white p-4 shadow-[0_8px_24px_rgba(20,35,26,0.06)] md:grid-cols-[2fr_3fr] md:gap-10 md:p-6">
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
            <blockquote className="font-headline-md text-[20px] font-medium leading-[1.35] text-[#14231a] md:text-[24px]">
              I didn't have much experience, but I really wanted to learn. I kept at it, even when it was hard, and
              now I work in tech.
            </blockquote>
            <div className="mt-4 flex items-center gap-3">
              <div>
                <p className="font-label-md text-label-md text-[#14231a]">Veronica Nakol Ngmalbini</p>
                <p className="font-label-sm text-caption text-on-surface-variant">Technology & Computing Careers</p>
              </div>
            </div>
            <Link
              to="/stories"
              className="mt-3 inline-flex items-center gap-1.5 text-[16px] font-semibold text-primary hover:underline"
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
            <p className="mb-5 text-center font-label-sm text-caption uppercase tracking-[0.12em] text-on-surface-variant">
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
        <Reveal className="mx-auto max-w-7xl">
          <PhotoHero photo="pupils-laptop" focus="50% 30%" inPage title="Help a student" text="Your gift pays for workshops, scholarships and internet." className="md:!min-h-[360px]">
            <Link to="/donate" className={primaryButton}>
              Give now <Icon name="favorite" className="text-[20px]" />
            </Link>
          </PhotoHero>
        </Reveal>
      </section>
    </PageLayout>
  )
}
