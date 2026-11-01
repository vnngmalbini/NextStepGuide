import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CareerFieldResults from '../components/career/CareerFieldResults'
import Icon from '../components/ui/Icon'
import NextStep from '../components/ui/NextStep'
import { useAuth } from '../context/AuthContext'
import { apiGet, apiPost } from '../services/apiClient'
import { photo } from '../data/careerImages'
import {
  computeTopTrait,
  getQuizTrack,
  JHS_PROGRAMME_RESULTS,
  JHS_QUESTIONS,
  PRIMARY_GUIDANCE,
  PRIMARY_QUESTIONS,
  RIASEC_TYPES,
  SHS_TERTIARY_QUESTIONS,
  SHS_TERTIARY_RESULTS,
  TOP_SHS_INSTITUTIONS,
  computeRiasecProfile,
} from '../data/careerQuizContent'

const QUIZ_SECTIONS = ['careers', 'courses', 'institutions']
const QUIZ_STORAGE_KEY = 'nsg-career-quiz-v1'

function readStoredQuiz(track) {
  try {
    const stored = JSON.parse(sessionStorage.getItem(QUIZ_STORAGE_KEY) || 'null')
    if (stored?.track === track && stored.answers && typeof stored.step === 'number') return stored
  } catch {
    // Ignore unreadable session data and start fresh.
  }
  return null
}

function OptionImage({ option, className = '' }) {
  const optionPhoto = photo(option.image)
  if (!optionPhoto) return null

  return (
    <img
      src={optionPhoto.src}
      srcSet={optionPhoto.srcSet}
      sizes="(min-width: 1024px) 180px, (min-width: 640px) 240px, 96px"
      alt={optionPhoto.alt}
      width="640"
      height="480"
      loading="lazy"
      decoding="async"
      className={`object-cover object-center ${className}`}
    />
  )
}

export default function CareerQuiz() {
  const { user } = useAuth()
  const submittedRef = useRef(false)
  const cardRef = useRef(null)
  const restoredTrack = useRef(null)

  // Which quiz to show is driven entirely by the young person's registered
  // educational level - Primary and JHS get their own age-appropriate
  // question banks; everyone else (SHS, SHS graduate, Tertiary, and any
  // visitor without a known level) keeps the original quiz unchanged.
  const track = getQuizTrack(user?.educationLevel)
  const stored = readStoredQuiz(track)
  const [started, setStarted] = useState(() => Boolean(stored?.started))
  const [step, setStep] = useState(() => stored?.step ?? 0)
  const [answers, setAnswers] = useState(() => stored?.answers ?? {})
  const QUESTIONS =
    track === 'PRIMARY' ? PRIMARY_QUESTIONS : track === 'JHS' ? JHS_QUESTIONS : SHS_TERTIARY_QUESTIONS

  useEffect(() => {
    if (restoredTrack.current === track) return
    restoredTrack.current = track
    const next = readStoredQuiz(track)
    if (next) {
      setStarted(Boolean(next.started))
      setStep(next.step)
      setAnswers(next.answers)
    } else {
      setStarted(false)
      setStep(0)
      setAnswers({})
    }
  }, [track])

  useEffect(() => {
    sessionStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify({ track, started, step, answers }))
  }, [track, started, step, answers])

  const total = QUESTIONS.length
  const isComplete = step >= total
  const current = !isComplete ? QUESTIONS[step] : null
  const progress = Math.round((Math.min(step + (isComplete ? 0 : 1), total) / total) * 100)
  const hasAnswered = answers[step] !== undefined

  // Fire-and-forget audit record only - the question bank, scoring, and
  // displayed result are entirely client-side (the backend deliberately
  // stores no answer payload or matching algorithm yet), so this never
  // blocks or affects what the user sees.
  useEffect(() => {
    if (isComplete && user?.role === 'youth' && !submittedRef.current) {
      submittedRef.current = true
      apiPost('/quiz-responses/', {}).catch(() => {})
    }
    if (!isComplete) submittedRef.current = false
  }, [isComplete, user])

  // Beginners lose their place if the page stays scrolled down after
  // tapping Next on mobile, so bring the next question into view every step.
  useEffect(() => {
    if (started) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [step, started])

  const topTrait = useMemo(() => computeTopTrait(answers, QUESTIONS), [answers, QUESTIONS])
  const riasecProfile = useMemo(() => computeRiasecProfile(answers, QUESTIONS), [answers, QUESTIONS])
  const topScore = riasecProfile.scores[riasecProfile.rankedTypes[0]]
  const secondScore = riasecProfile.scores[riasecProfile.rankedTypes[1]]
  const hasCloseProfile = topScore - secondScore <= 1
  const profileLabels = riasecProfile.rankedTypes
    .slice(0, 3)
    .map((type) => RIASEC_TYPES[type].title)
    .join(' · ')

  const resultCopy =
    track === 'PRIMARY'
      ? PRIMARY_GUIDANCE[topTrait]
      : track === 'JHS'
        ? JHS_PROGRAMME_RESULTS[topTrait]
        : SHS_TERTIARY_RESULTS[topTrait]

  // Backend recommendations for the legacy field represented by the
  // strongest RIASEC type. The ranked profile remains visible to the user,
  // while the existing career records continue to be grouped by field.
  // Fetched only once results show, and only for the SHS/Tertiary
  // track (real tertiary institutions via CareerPath). A trait covers
  // several career fields (e.g. PRACTICAL → engineering, architecture &
  // planning, natural resources), so every matching field is offered, not
  // just one. JHS shows the fixed top-performing-SHS list below (no fetch
  // needed); Primary shows guidance only - no institution data exists for
  // that level yet, and this app never shows unverified/guessed data.
  const [careerPaths, setCareerPaths] = useState([])
  const [selectedPathId, setSelectedPathId] = useState(null)
  const [recLoading, setRecLoading] = useState(false)
  // A failed request is shown differently from "no careers for this result
  // yet", and can be retried without retaking the quiz.
  const [recError, setRecError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!isComplete || track !== 'SHS_TERTIARY') {
      setCareerPaths([])
      setSelectedPathId(null)
      setRecError(false)
      return
    }

    setRecLoading(true)
    setRecError(false)
    apiGet(`/career-paths/?trait=${topTrait}`)
      .then((data) => {
        const paths = data.results ?? data
        setCareerPaths(paths)
        setSelectedPathId(paths[0]?.id ?? null)
      })
      .catch(() => {
        setCareerPaths([])
        setSelectedPathId(null)
        setRecError(true)
      })
      .finally(() => setRecLoading(false))
  }, [isComplete, track, topTrait, reloadKey])

  const selectedPath = careerPaths.find((path) => path.id === selectedPathId) ?? null

  const selectOption = (optIndex) => {
    setAnswers((prev) => ({ ...prev, [step]: optIndex }))
  }

  const goNext = () => {
    if (!hasAnswered) return
    setStep((s) => Math.min(s + 1, total))
  }

  const goPrev = () => setStep((s) => Math.max(s - 1, 0))

  // Lets a young person answer the whole quiz from the keyboard: Enter
  // advances to the next question (or reveals results on the last one),
  // same as clicking the Next/See Results button.
  useEffect(() => {
    if (isComplete || !hasAnswered) return
    const onKeyDown = (e) => {
      if (e.key !== 'Enter') return
      e.preventDefault()
      if (!started) setStarted(true)
      setStep((s) => Math.min(s + 1, total))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [started, isComplete, hasAnswered, total])

  const retake = () => {
    sessionStorage.removeItem(QUIZ_STORAGE_KEY)
    setStarted(false)
    setStep(0)
    setAnswers({})
  }

  const continueFromIntro = () => {
    if (!hasAnswered) return
    setStarted(true)
    setStep((s) => Math.min(s + 1, total))
  }

  return (
    <>
      <div className="max-w-7xl mx-auto px-margin-mobile py-8 md:px-10 md:py-10">
        {!isComplete && started && (
          <section className="py-md text-center">
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-background mb-3">Career Discovery Quiz</h2>
            <p className="text-body-lg text-on-surface-variant max-w-lg mx-auto">
              Where Ambition Meets Direction. Find the path that matches your unique strengths and local
              community needs.
            </p>
          </section>
        )}

        {!isComplete ? (
          <>
          {!started ? (
          <div className="-mx-4 -mt-8 overflow-hidden bg-[#faf8f1] md:-mx-10 md:-mt-10">
            <section className="mx-auto grid max-w-7xl items-center gap-12 px-margin-mobile py-16 md:grid-cols-[minmax(0,0.92fr)_minmax(32rem,1fr)] md:px-10 md:py-24 lg:gap-20">
              <div>
                <span className="mb-8 inline-flex items-center gap-2 rounded-full bg-[#e8f1df] px-4 py-2 text-sm font-semibold uppercase tracking-wide text-[#285000]">
                  <Icon name="explore" className="text-[18px]" filled />
                  Career discovery quiz
                </span>
                <h1 className="max-w-xl font-headline-lg-mobile text-4xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#14231a] sm:text-5xl">
                  Let&apos;s explore what interests you.
                </h1>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#5b625a]">
                  This short quiz helps you discover career areas that match your interests, then points you toward
                  programmes and schools worth considering. It is a starting point for exploration, not a test and
                  not a prediction of your future.
                </p>
                <ul className="mt-6 max-w-xl space-y-3 text-[15px] leading-relaxed text-[#5b625a]">
                  <li className="flex items-start gap-2.5">
                    <Icon name="timer" className="mt-0.5 text-[18px] text-primary shrink-0" aria-hidden="true" />
                    <span>Takes about 5–7 minutes to answer {total} quick, multiple-choice questions.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Icon name="psychology" className="mt-0.5 text-[18px] text-primary shrink-0" aria-hidden="true" />
                    <span>Based on Holland&apos;s RIASEC model to highlight your natural interests, problem-solving style, and work preferences.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Icon name="lock" className="mt-0.5 text-[18px] text-primary shrink-0" aria-hidden="true" />
                    <span>
                      <strong>Your privacy is protected:</strong> Answers stay on your device during this session.
                      {user?.role === 'youth'
                        ? ' Signed-in accounts only record quiz completion, never individual answer selections.'
                        : ' No individual answers are stored on our servers.'}
                    </span>
                  </li>
                </ul>
                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <button
                    onClick={() => setStarted(true)}
                    className="inline-flex h-14 items-center justify-center gap-3 rounded-xl bg-primary px-8 text-lg font-semibold text-on-primary shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95 motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    Start the quiz
                    <Icon name="arrow_forward" className="text-2xl" />
                  </button>
                  <a href="#quiz-how-it-works" className="font-semibold text-primary underline-offset-4 hover:underline">
                    How it works
                  </a>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-2xl pr-3 pb-3">
                <div className="absolute inset-x-3 bottom-0 top-3 rounded-3xl bg-[#f1bd3e]" aria-hidden="true" />
                <div className="relative rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-[0_20px_50px_rgba(31,45,34,0.12)] sm:p-9">
                  <div className="mb-7 flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide text-[#687067]">
                    <span>Question {step + 1} of {total}</span>
                    <span className="text-primary">{current.category}</span>
                  </div>
                  <div className="mb-9 h-2 overflow-hidden rounded-full bg-[#eeeae0]">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <h3 className="max-w-lg font-headline-md text-2xl font-bold leading-tight text-[#14231a] sm:text-3xl">
                    {current.question}
                  </h3>
                  {current.hint && (
                    <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#5b625a]">
                      <Icon name="lightbulb" className="mt-0.5 text-[18px] text-primary" aria-hidden="true" />
                      {current.hint}
                    </p>
                  )}
                  <div className="mt-8 space-y-3">
                    {current.options.map((option, index) => (
                      <button
                        type="button"
                        key={option.title}
                        className={`group flex w-full items-center gap-3 overflow-hidden rounded-2xl border text-left text-base transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none ${
                          answers[step] === index
                            ? 'border-primary bg-[#e8f1df] font-semibold text-[#14231a]'
                            : 'border-[#e3ded2] bg-white text-[#28332b] hover:border-primary/60'
                        }`}
                        onClick={() => selectOption(index)}
                      >
                        <OptionImage option={option} className="h-16 w-20 shrink-0 sm:h-[72px] sm:w-24" />
                        <span className={`ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold ${
                          answers[step] === index ? 'bg-primary text-white' : 'bg-[#f4f1e9] text-[#28332b]'
                        }`}>
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span className="py-3 pr-3">{option.title}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={continueFromIntro}
                    disabled={!hasAnswered}
                    className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-white transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
                  >
                    {step === total - 1 ? 'See results' : 'Continue'}
                    <Icon name="arrow_forward" className="text-xl" />
                  </button>
                </div>
              </div>
            </section>

            <section id="quiz-how-it-works" className="bg-white px-margin-mobile py-16 md:px-10 md:py-24">
              <div className="mx-auto max-w-7xl">
                <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                  <h2 className="font-headline-lg-mobile text-4xl font-bold tracking-tight text-[#14231a] sm:text-5xl">How it works</h2>
                  <p className="max-w-md text-lg leading-relaxed text-[#5b625a]">
                    Honest answers give the most useful results. Go with your first instinct.
                  </p>
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                  {[
                    ['1', 'Answer the questions', 'Everyday choices about how you solve problems, work with people, and spend your energy. Go with your first instinct.'],
                    ['2', 'See suggested strengths', 'Get an interest profile you can use to explore — not a score of ability or a guaranteed career.'],
                    ['3', 'Explore your matches', 'Browse suggested careers, programmes that relate to them, and institutions in our directory.'],
                  ].map(([number, title, description]) => (
                    <article key={number} className="rounded-3xl border border-[#e9e4d8] bg-[#faf8f1] p-8">
                      <span className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-white">{number}</span>
                      <h3 className="font-headline-md text-2xl font-bold text-[#14231a]">{title}</h3>
                      <p className="mt-4 text-lg leading-relaxed text-[#5b625a]">{description}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            <section className="px-margin-mobile py-10 md:px-10 md:py-16">
              <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-[#102319] px-7 py-10 text-white sm:px-12 md:flex-row md:items-center">
                <div>
                  <h2 className="font-headline-md text-3xl font-bold sm:text-4xl">Ready to find your next step?</h2>
                  <p className="mt-3 text-lg text-white/75">A few honest answers can give you a clearer place to start.</p>
                </div>
                <button
                  onClick={() => setStarted(true)}
                  className="inline-flex h-14 shrink-0 items-center gap-3 rounded-xl bg-[#f1bd3e] px-7 text-lg font-bold text-[#14231a] transition-transform hover:-translate-y-0.5 active:scale-95"
                >
                  Start the quiz
                  <Icon name="arrow_forward" className="text-2xl" />
                </button>
              </div>
            </section>
          </div>
          ) : (
          <div className="-mx-4 -mt-8 overflow-hidden bg-[#faf8f1] md:-mx-10 md:-mt-10">
            <section className="mx-auto grid max-w-7xl items-start gap-12 px-margin-mobile py-16 md:grid-cols-[minmax(0,0.92fr)_minmax(32rem,1fr)] md:px-10 md:py-24 lg:gap-20">
              <div className="md:sticky md:top-24">
                <span className="mb-8 inline-flex items-center gap-2 rounded-full bg-[#e8f1df] px-4 py-2 text-sm font-semibold uppercase tracking-wide text-[#285000]">
                  <Icon name="explore" className="text-[18px]" filled />
                  Career discovery quiz
                </span>
                <h2 className="max-w-xl text-3xl font-bold leading-tight tracking-[-0.02em] text-[#14231a] sm:text-4xl">
                  There are no right or wrong answers.
                </h2>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#5b625a]">
                  Answer honestly and follow your first instinct. You can go back to change an answer at any time.
                </p>
                <div className="mt-8 flex items-center gap-3 text-sm font-semibold text-[#5b625a]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                    {step + 1}
                  </span>
                  <span>of {total} questions</span>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-2xl pr-3 pb-3">
                <div className="absolute inset-x-3 bottom-0 top-3 rounded-3xl bg-[#f1bd3e]" aria-hidden="true" />
                <div ref={cardRef} className="relative scroll-mt-6 rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-[0_20px_50px_rgba(31,45,34,0.12)] sm:p-9">
                  <div className="mb-7 flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide text-[#687067]">
                    <span>Question {step + 1} of {total}</span>
                    <span className="text-primary">{current.category}</span>
                  </div>
                  <div className="mb-9 h-2 overflow-hidden rounded-full bg-[#eeeae0]" aria-label={`${progress}% complete`}>
                    <div className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none" style={{ width: `${progress}%` }} />
                  </div>
                  <h3 id="quiz-question" className="max-w-lg font-headline-md text-2xl font-bold leading-tight text-[#14231a] sm:text-3xl">
                    {current.question}
                  </h3>
                  {current.hint && (
                    <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#5b625a]">
                      <Icon name="lightbulb" className="mt-0.5 text-[18px] text-primary" aria-hidden="true" />
                      {current.hint}
                    </p>
                  )}
                  <div
                    role="radiogroup"
                    aria-labelledby="quiz-question"
                    className="mt-8 space-y-3"
                  >
                {current.options.map((option, i) => {
                  const selected = answers[step] === i
                  return (
                    <button
                      key={option.title}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => selectOption(i)}
                      className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border-2 bg-white text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none ${
                        selected
                          ? 'border-primary shadow-[0_0_0_3px_rgba(54,104,0,0.15)]'
                          : 'border-outline-variant/40 hover:border-primary/60'
                      }`}
                    >
                      <OptionImage option={option} className="h-16 w-20 shrink-0 sm:h-[72px] sm:w-24" />
                      <div className="flex flex-1 items-center gap-2 py-3 pr-10">
                        <Icon name={option.icon} className="hidden shrink-0 text-[20px] text-primary sm:block" aria-hidden="true" />
                        <p className="font-body-md text-[15px] font-medium leading-snug text-on-surface sm:text-body-md">{option.title}</p>
                      </div>
                      <span
                        className={`absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border-2 transition-colors sm:top-3 sm:translate-y-0 ${
                          selected
                            ? 'border-primary bg-primary text-on-primary'
                            : 'border-outline-variant bg-white/90 text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Icon name="check" className="text-lg" />
                      </span>
                    </button>
                  )
                })}
                  </div>

                  <div className="mt-8 flex justify-between items-center gap-4">
                    <button
                      onClick={goPrev}
                      disabled={step === 0}
                      className="flex-1 h-14 px-2 rounded-full border-2 border-primary text-primary font-label-lg text-base sm:text-lg font-semibold flex items-center justify-center gap-1 sm:gap-2 hover:bg-primary/5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                    >
                      <Icon name="arrow_back" className="text-xl sm:text-2xl" />
                      <span className="sm:hidden">Back</span>
                      <span className="hidden sm:inline">Previous</span>
                    </button>
                    <button
                      onClick={goNext}
                      disabled={!hasAnswered}
                      className="flex-1 h-14 px-2 rounded-full bg-primary text-on-primary font-label-lg text-base sm:text-lg font-semibold flex items-center justify-center gap-1 sm:gap-2 shadow-lg active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
                    >
                      <span className="sm:hidden">{step === total - 1 ? 'Results' : 'Next'}</span>
                      <span className="hidden sm:inline">{step === total - 1 ? 'See Results' : 'Next Question'}</span>
                      <Icon name="arrow_forward" className="text-xl sm:text-2xl" />
                    </button>
                  </div>
                  {!hasAnswered && (
                    <p className="text-center text-label-md font-label-md text-on-surface-variant mt-4">
                      Choose an option to continue
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>
          )}
          </>
        ) : (
          <div className="space-y-6">
            {/* Result summary - the quiz's own explanation of why these paths fit. */}
            <section
              aria-labelledby="quiz-result-title"
              className="relative overflow-hidden rounded-3xl bg-[#1a2614] px-6 py-8 text-white sm:px-9 sm:py-10"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 200 180"
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinejoin="round"
                className="pointer-events-none absolute -right-2 top-0 hidden h-44 text-[#22351a] md:block"
              >
                <path d="M30 175V70L105 10l75 60" />
                <path d="M85 175v-55h40v55" />
                <path d="M0 175h200" />
              </svg>
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/85">
                    <Icon name={resultCopy.icon || 'explore'} className="text-[15px]" aria-hidden="true" />
                    Career areas to explore
                  </span>
                  <button
                    type="button"
                    onClick={retake}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#1a2614]/60 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Icon name="refresh" className="text-[17px]" aria-hidden="true" />
                    Retake quiz
                  </button>
                </div>
                <h1
                  id="quiz-result-title"
                  className="mt-6 max-w-3xl break-words font-headline-lg text-[30px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[40px]"
                >
                  Your Next Chapter Starts Here.
                </h1>
                <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-white/75">
                  Explore the careers that match your interests, discover the programmes that can prepare you, and
                  find educational opportunities worth considering.
                </p>
                <p className="mt-4 max-w-2xl text-[16px] font-semibold text-white">{resultCopy.title}</p>
                <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-white/75">{resultCopy.desc}</p>
                <div className="mt-6 max-w-2xl rounded-2xl border border-white/15 bg-white/5 p-4">
                  <p className="text-sm font-semibold text-white">
                    Your interest profile: {profileLabels}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-white/70">
                    {hasCloseProfile
                      ? 'Your answers show a blend of interests rather than one strong preference. Explore more than one area before deciding.'
                      : 'Your answers leaned most strongly toward the areas above. Use them as starting points for further exploration.'}
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  {track !== 'PRIMARY' && (
                    <Link
                      to="/scholarships"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#1a2614] transition-colors hover:bg-[#eef4e6]"
                    >
                      Find matching scholarships <Icon name="arrow_forward" className="text-[17px]" aria-hidden="true" />
                    </Link>
                  )}
                  <Link
                    to="/ai-chat"
                    className="inline-flex items-center rounded-xl bg-[#2d5a0e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#244a0b]"
                  >
                    Talk it through with the AI Counsellor
                  </Link>
                </div>
              </div>
            </section>

            <details className="rounded-2xl border border-[#e3e5dc] bg-white text-left">
              <summary className="cursor-pointer px-5 py-4 font-semibold text-[#1a2614]">
                How these results are calculated
              </summary>
              <div className="border-t border-[#e3e5dc] px-5 py-4 text-sm leading-relaxed text-on-surface-variant">
                <p>
                  This quiz is inspired by Holland&apos;s RIASEC career-interest model. Your answers are grouped
                  into interest areas such as practical work, investigation, creativity, helping people, leadership,
                  and organisation.
                </p>
                <p className="mt-3">
                  The result reflects interests and preferences only. It does not measure intelligence, academic
                  ability, personality, or guarantee success in a career. Consider the suggested areas alongside
                  your subjects, skills, opportunities, and a conversation with a teacher or career counsellor.
                </p>
              </div>
            </details>

            {recLoading ? (
              <section aria-busy="true" aria-label="Loading your suggested careers">
                <p className="sr-only">Finding careers for your result…</p>
                <div className="mb-6 h-8 w-64 max-w-full animate-pulse rounded-lg bg-[#eeefe8]" aria-hidden="true" />
                <div
                  className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]"
                  aria-hidden="true"
                >
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-56 animate-pulse rounded-2xl bg-[#eeefe8]" />
                  ))}
                </div>
              </section>
            ) : track === 'PRIMARY' ? (
              <div className="mx-auto max-w-2xl rounded-2xl border border-[#e3e5dc] bg-white p-lg text-left">
                <h4 className="mb-4 flex items-center gap-2 font-headline-sm text-headline-sm text-lg text-on-surface">
                  <Icon name="lightbulb" className="text-2xl text-primary" aria-hidden="true" />
                  Subjects to focus on
                </h4>
                <ul className="space-y-3">
                  {resultCopy.focusAreas.map((area) => (
                    <li key={area} className="flex items-start gap-3">
                      <Icon name="check_circle" className="mt-0.5 text-2xl text-primary" aria-hidden="true" />
                      <span className="text-body-lg text-on-surface">{area}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 text-body-md text-on-surface-variant">
                  Talk to your current school or your district education office about progressing to JHS.
                </p>
              </div>
            ) : track === 'JHS' ? (
              <div className="grid grid-cols-1 gap-6 text-left md:grid-cols-2">
                <div className="rounded-2xl border border-[#e3e5dc] bg-white p-lg">
                  <h4 className="mb-4 flex items-center gap-2 font-headline-sm text-headline-sm text-lg text-on-surface">
                    <Icon name="account_balance" className="text-2xl text-primary" aria-hidden="true" />
                    Top 10 SHS to Consider
                  </h4>
                  <p className="mb-4 text-body-md text-on-surface-variant">
                    Ghana&apos;s most consistently top-performing senior high schools from across the country,
                    not just your own region.
                  </p>
                  <ul className="space-y-3">
                    {TOP_SHS_INSTITUTIONS.map((inst) => (
                      <li key={inst.name} className="flex items-start gap-3">
                        <Icon name="school" className="mt-0.5 text-2xl text-primary" aria-hidden="true" />
                        <span className="text-body-lg text-on-surface">
                          {inst.name}
                          {inst.region && <span className="text-on-surface-variant">, {inst.region}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#e3e5dc] bg-white p-lg">
                  <h4 className="mb-4 flex items-center gap-2 font-headline-sm text-headline-sm text-lg text-on-surface">
                    <Icon name="menu_book" className="text-2xl text-primary" aria-hidden="true" />
                    Recommended SHS Programme
                  </h4>
                  <ul className="space-y-3">
                    {resultCopy.suggestedProgrammes.map((programme) => (
                      <li key={programme} className="flex items-start gap-3">
                        <Icon name="check_circle" className="mt-0.5 text-2xl text-primary" aria-hidden="true" />
                        <span className="text-body-lg text-on-surface">{programme}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : selectedPath ? (
              <div className="grid items-start gap-6 text-left lg:grid-cols-[15.5rem_minmax(0,1fr)]">
                <section aria-labelledby="suggested-fields-title">
                  <h2 id="suggested-fields-title" className="font-headline-md text-[20px] font-semibold text-[#1a2614]">
                    Suggested fields
                  </h2>
                  <p className="mb-4 mt-0.5 text-sm text-on-surface-variant">
                    {careerPaths.length === 1 ? '1 field matches' : `${careerPaths.length} fields match`} your answers
                  </p>
                  <ul className="space-y-2" aria-label="Career fields">
                    {careerPaths.map((path, index) => {
                      const active = path.id === selectedPathId
                      return (
                        <li key={path.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedPathId(path.id)}
                            aria-pressed={active}
                            className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                              active
                                ? 'border-[#1a2614] bg-[#1a2614] text-white'
                                : 'border-[#e3e5dc] bg-white text-[#1a2614] hover:border-[#1a2614]/30'
                            }`}
                          >
                            <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold ${
                              active ? 'bg-[#cfe6b4] text-[#1a2614]' : 'bg-[#f1f4ee] text-on-surface-variant'
                            }`}
                            >
                            {index + 1}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-[15px] font-semibold leading-snug">{path.title}</span>
                              {Number.isFinite(path.career_count) && (
                                <span className={`block text-xs ${active ? 'text-white/70' : 'text-on-surface-variant'}`}>
                                  {path.career_count} {path.career_count === 1 ? 'career' : 'careers'}
                                </span>
                              )}
                            </span>
                            <Icon
                              name="chevron_right"
                              className={`shrink-0 text-xl ${active ? 'text-white' : 'text-on-surface-variant'}`}
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>

                <section
                  aria-labelledby="selected-field-title"
                  className="overflow-hidden rounded-3xl border border-[#e3e5dc] bg-white"
                >
                  <div className="p-5 sm:p-7">
                  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                    <div className="min-w-0">
                      {selectedPathId === careerPaths[0]?.id && (
                        <span className="mb-2 inline-block rounded-md bg-[#e3f0d6] px-2 py-0.5 text-[11px] font-semibold text-[#285000]">
                          Top match
                        </span>
                      )}
                      <h3
                        id="selected-field-title"
                        className="break-words font-headline-md text-[24px] font-semibold leading-tight text-[#1a2614]"
                      >
                        {selectedPath.title}
                      </h3>
                      {selectedPath.description && (
                        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-on-surface-variant">{selectedPath.description}</p>
                      )}
                    </div>
                    <Link
                      to={`/career-fields/${selectedPath.id}`}
                      className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-[#d5d9cc] px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-[#f4f5f0]"
                    >
                      View full field <Icon name="arrow_forward" className="text-[17px]" aria-hidden="true" />
                    </Link>
                  </div>

                  <CareerFieldResults
                    key={selectedPath.id}
                    careerPath={selectedPath}
                    limit={4}
                    expandable
                    fieldLink={`/career-fields/${selectedPath.id}`}
                    sections={QUIZ_SECTIONS}
                    matchContext={{
                      interestTitle: RIASEC_TYPES[riasecProfile.rankedTypes[0]]?.title,
                      interestDescription: RIASEC_TYPES[riasecProfile.rankedTypes[0]]?.description,
                      fieldTitle: selectedPath.title,
                    }}
                  />
                  <p className="mt-5 border-t border-[#eeefe8] pt-4 text-sm leading-relaxed text-on-surface-variant">
                    These fields match the kinds of activities you chose most often in the quiz. They are ideas to
                    explore, not a prediction or a guarantee of admission or a job. Talk them through with a teacher,
                    your family or a mentor.
                  </p>
                  </div>
                </section>
              </div>
            ) : (
              <section
                aria-live="polite"
                className="mx-auto max-w-2xl rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest p-6 text-center sm:p-8"
              >
                <Icon
                  name={recError ? 'wifi_off' : 'travel_explore'}
                  className="mb-3 text-4xl text-primary"
                  aria-hidden="true"
                />
                <h3 className="mb-2 font-headline-sm text-headline-sm text-on-surface">
                  {recError ? "We couldn't load your suggested careers" : 'Career suggestions are on the way'}
                </h3>
                <p className="mb-5 text-body-md text-on-surface-variant">
                  {recError
                    ? 'Please check your connection and try again. Your quiz result above is saved on this page.'
                    : "We're still adding careers for this result. In the meantime, the AI Career Counsellor can talk through options with you."}
                </p>
                {recError ? (
                  <button
                    type="button"
                    onClick={() => setReloadKey((key) => key + 1)}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-label-lg text-base text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Icon name="refresh" className="text-xl" aria-hidden="true" />
                    Try again
                  </button>
                ) : (
                  <Link to="/ai-chat" className="read-more-link">
                    Talk to the AI Career Counsellor <Icon name="arrow_forward" className="text-base" aria-hidden="true" />
                  </Link>
                )}
              </section>
            )}

            <div className="mt-8">
              <NextStep
                title="Your Next Step"
                description="Connect your results to schools and funding. Browse educational institutions offering these programmes, or search for scholarships to support your path."
                to="/institutions"
                action="Explore Educational Institutions"
                secondaryTo="/scholarships"
                secondaryAction="Find Scholarships"
              />
            </div>
          </div>
        )}
      </div>
    </>
  )
}
