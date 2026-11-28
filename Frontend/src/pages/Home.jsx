import { useEffect, useRef, useState } from 'react'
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
    tone: 'green',
    question: "I don't know which career to choose.",
    title: 'Discover Your Career',
    description: 'Explore careers that align with your interests, strengths, and aspirations.',
    cta: 'Take the Career Quiz',
    to: '/career-quiz',
  },
  {
    icon: 'school',
    tone: 'teal',
    question: 'I want to know which school or course to choose.',
    title: 'Explore Schools & Courses',
    description:
      'Discover educational institutions, available courses, admission requirements, and possible pathways to your future career.',
    cta: 'Explore Education Options',
    to: '/institutions',
  },
  {
    icon: 'emoji_events',
    tone: 'amber',
    question: 'I need financial support for my education.',
    title: 'Find Scholarships',
    description: 'Explore scholarship opportunities, eligibility requirements, application deadlines, and funding information.',
    cta: 'Browse Scholarships',
    to: '/scholarships',
  },
  {
    icon: 'menu_book',
    tone: 'blue',
    question: 'I want to keep learning while I decide.',
    title: 'Explore Learning Opportunities',
    description: 'Find study materials, book recommendations, and listed internships or programmes you can pursue at your own pace.',
    cta: 'Browse Learning Resources',
    to: '/learning',
  },
]

// Soft, distinct tints so the four paths are easy to tell apart at a glance.
// Each accent passes WCAG AA contrast (4.5:1+) on its own background.
const SERVICE_TONES = {
  green: { card: 'bg-[#eef5e6]', accent: 'text-[#2f5c00]', ring: 'hover:ring-[#2f5c00]/25' },
  teal: { card: 'bg-[#e6f2ef]', accent: 'text-[#0d5e51]', ring: 'hover:ring-[#0d5e51]/25' },
  amber: { card: 'bg-[#fbf1dc]', accent: 'text-[#7a4f00]', ring: 'hover:ring-[#7a4f00]/25' },
  blue: { card: 'bg-[#e8eff8]', accent: 'text-[#25507f]', ring: 'hover:ring-[#25507f]/25' },
}

const JOURNEY = [
  {
    title: 'Discover your interests and strengths',
    description: 'Answer a short set of questions about how you like to work, learn, and spend your energy.',
    image: 'step-discover',
    imageAlt: 'A boy concentrating as he writes his answers on a sheet of paper.',
    focus: '!object-[47%_50%]',
  },
  {
    title: 'Explore suitable careers',
    description: 'See career suggestions based on your answers, then open any that you want to understand better.',
    image: 'step-careers',
    imageAlt: 'A young scientist at work in a laboratory, one of many careers to explore.',
    focus: '!object-[50%_30%]',
  },
  {
    title: 'Find courses and institutions',
    description: 'Connect each career to programmes and schools that actually offer them.',
    image: 'step-institutions',
    imageAlt: 'University students listening to a lecture in a lecture hall.',
    focus: '!object-[50%_45%]',
  },
  {
    title: 'Discover scholarships and learning opportunities',
    description: 'Look at funding, books, and listed programmes that may support the path you are considering.',
    image: 'step-scholarships',
    imageAlt: 'A smiling graduate in cap and gown holding her certificate.',
    focus: '!object-[68%_40%]',
  },
  {
    title: 'Take the next step toward your goals',
    description: 'Compare options, talk them through, and return whenever you are ready to continue.',
    image: 'step-next',
    imageAlt: 'A mentor talking through options with a young man across a desk.',
    focus: '!object-[35%_40%]',
  },
]

const btnBase =
  'inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-3.5 font-label-md text-label-md pressable'

const h2Class = 'font-display-lg text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-[#14231a] md:text-[36px]'

function Eyebrow({ children, className = '' }) {
  return (
    <p className={`mb-3 font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary ${className}`}>
      {children}
    </p>
  )
}

/**
 * The five "How it works" steps as photo cards: each picture shows what the
 * step is about, and a dark gradient from the bottom keeps the white text
 * readable.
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
            className={`group relative isolate flex min-h-[340px] w-[84%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-[#14231a] p-6 shadow-[0_10px_30px_rgba(20,35,26,0.12)] transition-[transform,opacity] duration-300 ease-out-soft max-md:origin-left ${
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
              srcSet={`/images/careers/${step.image}-384.webp 384w, /images/careers/${step.image}-640.webp 640w, /images/careers/${step.image}-960.webp 960w`}
              src={`/images/careers/${step.image}-640.webp`}
            />
            <div
              className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0f1b0c] from-[8%] via-[#0f1b0c]/70 via-[45%] to-[#0f1b0c]/5"
              aria-hidden="true"
            />
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-on-primary shadow-md ring-2 ring-white/80">
              {i + 1}
            </span>
            <div className="mt-auto pt-10">
              <h3 className="mb-1.5 font-headline-sm text-[18px] font-bold leading-snug text-white">{step.title}</h3>
              <p className="text-[15px] leading-6 text-white/85">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* Step dots, phones only. Each is a 24px-wide target even though the
          visible dot is small. */}
      <div className="mt-4 flex items-center justify-center gap-1 md:hidden">
        {JOURNEY.map((step, i) => (
          <button
            key={step.title}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Go to step ${i + 1}: ${step.title}`}
            aria-current={active === i ? 'step' : undefined}
            className="pressable flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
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
          <div className="absolute inset-0 bg-[#0f1b0c]/75 md:bg-transparent md:bg-gradient-to-r md:from-[#0f1b0c]/90 md:via-[#0f1b0c]/65 md:to-[#0f1b0c]/30 lg:from-[#14231a] lg:via-[#14231a]/35 lg:to-[#14231a]/5" />
        </div>

        <div className="mx-auto w-full max-w-7xl">
          <div className="max-w-2xl lg:max-w-[560px] xl:max-w-[600px]">
            <p className="mb-3 font-label-sm text-[11px] font-semibold uppercase tracking-[0.08em] text-[#b7f481] sm:mb-5 sm:text-label-sm sm:tracking-[0.14em]">
              Career guidance <span aria-hidden="true">•</span> Education <span aria-hidden="true">•</span> Opportunities
            </p>
            {/* Scales with the screen so it stays on two lines on phones. */}
            <h1 className="font-display-lg text-[clamp(30px,9.4vw,42px)] font-extrabold leading-[1.05] tracking-[-0.03em] text-white sm:text-[52px] lg:text-[58px] lg:leading-[1.02] xl:text-[64px]">
              <span className="whitespace-nowrap">Where Ambition</span> <span className="block whitespace-nowrap text-[#9cd769]">Meets Direction.</span>
            </h1>
            <p className="mt-4 max-w-lg font-body-lg text-[16px] leading-relaxed text-white/90 sm:mt-6 sm:text-[18px]">
              Find careers that fit your interests, then explore schools, programmes and scholarships in Ghana.
            </p>
            {/* Repeats the paragraph above, so phones show just one. */}
            <p className="mt-3 hidden max-w-lg font-body-md text-body-md text-white/75 sm:block">
              Helping young people across northern Ghana access the guidance and educational opportunities they need
              to shape their futures.
            </p>
            {/* Phones: the quiz is the one main action, full width; the two
                secondary actions sit side by side underneath, lighter and
                shorter, so the stack reads as "do this, or one of these". */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:flex sm:flex-row sm:flex-wrap">
              <Link to="/career-quiz" className={`${btnBase} col-span-2 bg-primary text-on-primary shadow-md hover:shadow-lg`}>
                Take the career quiz
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
              {[
                { to: '/institutions', label: 'Find a school', short: 'Schools', icon: 'school' },
                { to: '/scholarships', label: 'Find scholarships', short: 'Scholarships', icon: 'emoji_events' },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-label={link.label}
                  className={`${btnBase} gap-1.5 border border-white/30 bg-white/10 text-white backdrop-blur-md hover:border-white/60 hover:bg-white/20 max-sm:min-h-11 max-sm:px-3 max-sm:py-2.5`}
                >
                  <Icon name={link.icon} className="text-[18px] text-[#b7f481] sm:hidden" aria-hidden="true" />
                  <span className="sm:hidden">{link.short}</span>
                  <span className="hidden sm:inline">{link.label}</span>
                </Link>
              ))}
            </div>
            <Link
              to="/learning"
              className="pressable mt-4 inline-flex items-center gap-1.5 font-label-md text-label-md text-white/85 underline-offset-4 hover:text-white hover:underline sm:mt-5"
            >
              Or explore learning resources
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
                <p className="mt-1 font-label-sm text-label-sm text-on-surface-variant">{stat.label}</p>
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
              Everything You Need for Your Next Step
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-on-surface-variant md:font-body-lg md:text-body-lg">
              Explore your possibilities, discover educational pathways, and find opportunities to help you move
              forward.
            </p>
          </div>
          {/* Phones: each path is a compact tappable row (icon, title, the
              student's question, arrow) so all four fit in about one screen
              instead of a long scroll. From md up: the full card with
              description and button. */}
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5">
            {SERVICES.map((service) => {
              const tone = SERVICE_TONES[service.tone]
              return (
                <li key={service.title}>
                  {/* The whole card is the link. On hover it lifts slightly
                      and its button and arrow respond, showing it's one target. */}
                  <Link
                    to={service.to}
                    className={`group relative isolate flex h-full items-center gap-4 overflow-hidden rounded-2xl p-4 ring-1 ring-black/[0.04] transition-[transform,box-shadow] duration-300 ease-out-soft active:scale-[0.98] md:flex-col md:items-stretch md:gap-0 md:rounded-3xl md:p-8 md:hover:-translate-y-1 md:hover:shadow-[0_18px_40px_rgba(20,35,26,0.10)] md:hover:ring-2 motion-reduce:md:hover:translate-y-0 ${tone.card} ${tone.ring}`}
                  >
                    {/* Large faded icon in the corner (md+): gives each card its
                        own character without competing with the text. */}
                    <Icon
                      name={service.icon}
                      aria-hidden="true"
                      className={`pointer-events-none absolute -bottom-6 -right-4 -z-10 hidden text-[180px] leading-none opacity-[0.07] transition-transform duration-500 ease-out-soft group-hover:-rotate-6 group-hover:scale-105 md:block ${tone.accent}`}
                    />

                    <div className="flex shrink-0 items-start gap-3 md:mb-5">
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm ${tone.accent}`}>
                        <Icon name={service.icon} className="text-[24px]" aria-hidden="true" />
                      </span>
                      {/* The student's own question as a speech bubble (md+). */}
                      <p className="relative mt-1 hidden rounded-2xl rounded-tl-md bg-white/80 px-3.5 py-2 text-[14px] font-medium italic leading-snug text-[#3d4a3f] shadow-sm md:block">
                        &ldquo;{service.question}&rdquo;
                      </p>
                    </div>

                    <div className="min-w-0 flex-1 md:flex md:flex-col">
                      <h3 className="font-headline-sm text-[17px] font-bold leading-tight tracking-[-0.01em] text-[#14231a] md:mb-2 md:text-[24px]">
                        {service.title}
                      </h3>
                      {/* On phones the question doubles as the short description. */}
                      <p className="mt-1 text-[13.5px] italic leading-snug text-[#4a554c] md:hidden">&ldquo;{service.question}&rdquo;</p>
                      <p className="mb-7 hidden max-w-md flex-1 text-[15px] leading-6 text-[#4a554c] md:block">{service.description}</p>
                      <span
                        className={`hidden w-fit items-center gap-2 rounded-full bg-white px-4 py-2.5 font-label-md text-label-md shadow-sm transition-shadow duration-300 group-hover:shadow-md md:inline-flex ${tone.accent}`}
                      >
                        {service.cta}
                        <Icon
                          name="arrow_forward"
                          className="text-[18px] transition-transform duration-300 ease-spring group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 md:hidden ${tone.accent}`} aria-hidden="true">
                      <Icon name="chevron_right" className="text-[22px]" />
                    </span>
                  </Link>
                </li>
              )
            })}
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
          <JourneySteps />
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
