import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CareerFieldResults from '../components/career/CareerFieldResults'
import Icon from '../components/ui/Icon'
import NextStep from '../components/ui/NextStep'
import { useAuth } from '../context/AuthContext'
import { apiGet, apiPost } from '../services/apiClient'
import { photo } from '../data/careerImages'
import { CardGridSkeleton } from '../components/ui/Skeleton'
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

function readStoredQuiz(track, storageKey, questions) {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    if (stored?.track !== track || !stored.answers || !Number.isInteger(stored.step)) return null
    const answers = {}
    questions.forEach((question, index) => {
      const answer = stored.answers[index]
      if (Number.isInteger(answer) && answer >= 0 && answer < question.options.length) answers[index] = answer
    })
    const firstUnanswered = questions.findIndex((_, index) => answers[index] === undefined)
    return {
      ...stored,
      answers,
      step: Math.max(0, Math.min(stored.step, firstUnanswered === -1 ? questions.length : firstUnanswered)),
    }
  } catch {
    // Ignore unreadable session data and start fresh.
  }
  return null
}

function QuizOption({ option, index, selected, onSelect }) {
  const image = photo(option.image)
  const [failedSrc, setFailedSrc] = useState(null)
  return (
    <button type="button" aria-pressed={selected} onClick={onSelect}
      className={`quiz-answer group ${selected ? 'quiz-answer-selected' : ''}`}>
      <div className="quiz-answer-image">
        {image && failedSrc !== image.src ? <img src={image.src} srcSet={image.srcSet} sizes="(min-width: 1100px) 300px, (min-width: 640px) 40vw, 90vw" alt={image.alt || option.title} loading="lazy" decoding="async" onError={() => setFailedSrc(image.src)} /> : <Icon name={option.icon || 'explore'} className="text-4xl text-primary" />}
      </div>
      <span className="quiz-answer-label">
        <span className="quiz-answer-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
        <span className="quiz-answer-check" aria-hidden="true"><Icon name={selected ? 'check' : 'add'} className="text-[16px]" /></span>
        <span className="min-w-0 flex-1">{option.title}</span>
      </span>
    </button>
  )
}

export default function CareerQuiz() {
  const { user } = useAuth()
  const track = getQuizTrack(user?.educationLevel)
  const storageKey = `${QUIZ_STORAGE_KEY}:${user?.id || 'guest'}`
  return <CareerQuizSession key={`${storageKey}:${track}`} user={user} track={track} storageKey={storageKey} />
}

function CareerQuizSession({ user, track, storageKey }) {
  const QUESTIONS =
    track === 'PRIMARY' ? PRIMARY_QUESTIONS : track === 'JHS' ? JHS_QUESTIONS : SHS_TERTIARY_QUESTIONS
  const [stored] = useState(() => readStoredQuiz(track, storageKey, QUESTIONS))
  const submittedRef = useRef(false)
  const submissionKey = useRef(stored?.submissionKey || null)
  const [saveError,setSaveError] = useState('')
  const [saveStatus,setSaveStatus] = useState('')
  const [saveRetry,setSaveRetry] = useState(0)
  const cardRef = useRef(null)
  const questionRef = useRef(null)
  const [started, setStarted] = useState(() => Boolean(stored?.started))
  const [step, setStep] = useState(() => stored?.step ?? 0)
  const [answers, setAnswers] = useState(() => stored?.answers ?? {})
  useEffect(() => {
    if (user?.role === 'youth' && !submissionKey.current) {
      const bytes = crypto.getRandomValues(new Uint8Array(16))
      bytes[6] = (bytes[6] & 15) | 64
      bytes[8] = (bytes[8] & 63) | 128
      const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
      submissionKey.current = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
    }
    try { sessionStorage.setItem(storageKey, JSON.stringify({ track, started, step, answers, submissionKey:submissionKey.current })) } catch { /* Session storage may be unavailable. Answers remain in memory. */ }
  }, [track, started, step, answers, storageKey, user?.role])

  const total = QUESTIONS.length
  const isComplete = step >= total
  const current = !isComplete ? QUESTIONS[step] : null
  const progress = Math.round((Math.min(step + (isComplete ? 0 : 1), total) / total) * 100)
  const hasAnswered = answers[step] !== undefined

  useEffect(() => {
    if (isComplete && user?.role === 'youth' && !submittedRef.current) {
      submittedRef.current = true
      const key = submissionKey.current
      setSaveError('');setSaveStatus('Saving your quiz result...')
      apiPost('/quiz-responses/', { track, answers, submission_key: key })
        .then(() => { if (submissionKey.current === key) setSaveStatus('Quiz result saved.') })
        .catch(error => {
          if (submissionKey.current !== key) return
          submittedRef.current = false
          setSaveStatus('')
          setSaveError(error.message)
        })
    }
    if (!isComplete) submittedRef.current = false
  }, [isComplete, user, track, answers, saveRetry])

  // Beginners lose their place if the page stays scrolled down after
  // tapping Next on mobile, so bring the next question into view every step.
  useEffect(() => {
    if (started) {
      questionRef.current?.focus({ preventScroll: true })
      cardRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [step, started])

  const topTrait = useMemo(() => computeTopTrait(answers, QUESTIONS), [answers, QUESTIONS])
  const riasecProfile = useMemo(() => computeRiasecProfile(answers, QUESTIONS), [answers, QUESTIONS])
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
    let currentRequest = true
    apiGet(`/career-paths/?trait=${topTrait}&view=quiz`)
      .then((data) => {
        if (!currentRequest) return
        const paths = data.results ?? data
        setCareerPaths(paths)
        setSelectedPathId(paths[0]?.id ?? null)
      })
      .catch(() => {
        if (!currentRequest) return
        setCareerPaths([])
        setSelectedPathId(null)
        setRecError(true)
      })
      .finally(() => { if (currentRequest) setRecLoading(false) })
    return () => { currentRequest = false }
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
      if (e.key !== 'Enter' || e.target.closest('button, input, textarea, select, a')) return
      e.preventDefault()
      if (!started) setStarted(true)
      setStep((s) => Math.min(s + 1, total))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [started, isComplete, hasAnswered, total])

  const retake = () => {
    try { sessionStorage.removeItem(storageKey) } catch { /* unavailable storage */ }
    submissionKey.current = null
    submittedRef.current = false
    setSaveError('')
    setSaveStatus('')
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
      <div className="mx-auto max-w-7xl px-margin-mobile py-6 md:px-10 md:py-8">
        {isComplete && saveStatus && <p role="status" className="p-3">{saveStatus}</p>}
        {isComplete && saveError && <p role="alert" className="p-3 text-error">Could not save your result: {saveError} <button className="underline" onClick={()=>setSaveRetry(n=>n+1)}>Retry saving</button></p>}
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
          <div className="-mx-4 overflow-hidden bg-[#faf8f1] md:-mx-10">
            <section className="mx-auto grid max-w-7xl items-start gap-8 px-margin-mobile py-8 grid-cols-1 md:px-10 md:py-10 xl:gap-10">
              <div>
                <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#e8f1df] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#285000]">
                  <Icon name="explore" className="text-[18px]" filled />
                  Career discovery quiz
                </span>
                <h1 className="max-w-xl font-headline-lg-mobile text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-[#14231a] sm:text-5xl">
                  Find a direction that fits you.
                </h1>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#5b625a]">
                  Answer a few quick questions to discover interest areas, careers, courses, and schools worth exploring.
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5 text-sm font-semibold text-[#465245]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                    <Icon name="timer" className="text-[17px] text-primary" aria-hidden="true" /> 5–7 minutes
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                    <Icon name="quiz" className="text-[17px] text-primary" aria-hidden="true" /> {total} questions
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm">
                    <Icon name="lock" className="text-[17px] text-primary" aria-hidden="true" /> Private
                  </span>
                </div>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    onClick={() => setStarted(true)}
                    className="inline-flex h-12 items-center justify-center gap-3 rounded-xl bg-primary px-7 text-base font-semibold text-on-primary shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95 motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    Start exploring
                    <Icon name="arrow_forward" className="text-xl" />
                  </button>
                  <a href="#quiz-how-it-works" className="font-semibold text-primary underline-offset-4 hover:underline">
                    How it works
                  </a>
                </div>
              </div>

              <div className="relative mx-auto w-full min-w-0">

                <div className="relative rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-[0_12px_40px_rgba(31,45,34,0.07)] sm:p-7">
                  <div className="mb-4 flex items-center justify-between gap-4 text-xs font-bold uppercase tracking-wide text-[#687067]">
                    <span>Question {step + 1} of {total}</span>
                    <span className="text-primary">{current.category}</span>
                  </div>
                  <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-[#eeeae0]">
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
                  <p className="mt-3 text-sm text-on-surface-variant">Choose the answer that feels most like you.</p>
                  <div className="quiz-answer-grid mt-5" role="group" aria-label={current.question}>
                    {current.options.map((option, index) => <QuizOption key={option.title} option={option} index={index} selected={answers[step] === index} onSelect={() => selectOption(index)} />)}
                  </div>
                  <button
                    type="button"
                    onClick={continueFromIntro}
                    disabled={!hasAnswered}
                    className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-white transition-colors hover:bg-on-primary-container disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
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
                    ['1', 'Answer honestly', 'Choose what feels most like you.'],
                    ['2', 'See your interests', 'Get a simple profile to guide your search.'],
                    ['3', 'Explore your options', 'Browse related careers, courses, and schools.'],
                  ].map(([number, title, description]) => (
                    <article key={number} className="rounded-3xl border border-[#e9e4d8] bg-[#faf8f1] p-8">
                      <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-white">{number}</span>
                      <h3 className="font-headline-md text-xl font-bold text-[#14231a]">{title}</h3>
                      <p className="mt-3 text-base leading-relaxed text-[#5b625a]">{description}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            <section className="px-margin-mobile py-10 md:px-10 md:py-16">
              <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-[#102319] px-7 py-10 text-white sm:px-12 md:flex-row md:items-center">
                <div>
                  <h2 className="font-headline-md text-3xl font-bold sm:text-4xl">Ready to get started?</h2>
                  <p className="mt-3 text-base text-white/75">A few answers can point you in the right direction.</p>
                </div>
                <button
                  onClick={() => setStarted(true)}
                  className="inline-flex h-14 shrink-0 items-center gap-3 rounded-xl bg-[#f1bd3e] px-7 text-lg font-bold text-[#14231a] transition-transform hover:-translate-y-0.5 active:scale-95"
                >
                  Start exploring
                  <Icon name="arrow_forward" className="text-xl" />
                </button>
              </div>
            </section>
          </div>
          ) : (
          <div className="-mx-4 -mt-8 overflow-hidden bg-[#faf8f1] md:-mx-10 md:-mt-10">
            <section className="mx-auto grid max-w-7xl items-start gap-6 px-margin-mobile py-8 grid-cols-1 md:px-10 md:py-10 xl:gap-10">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#e8f1df] px-4 py-2 text-sm font-semibold uppercase tracking-wide text-[#285000]">
                      <Icon name="explore" className="text-[18px]" filled />
                      Career discovery quiz
                    </span>
                    <h2 className="max-w-xl text-3xl font-bold leading-tight tracking-[-0.02em] text-[#14231a] sm:text-4xl">
                      There are no right or wrong answers.
                    </h2>
                    <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#5b625a]">
                      Answer honestly and follow your first instinct. You can go back to change an answer at any time.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Start over and clear your quiz answers?')) retake()
                    }}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d5d9cc] bg-white px-4 py-2 text-sm font-semibold text-[#1a2614] hover:bg-[#f4f5f0]"
                  >
                    <Icon name="refresh" className="text-[17px]" aria-hidden="true" />
                    Start over
                  </button>
                </div>
              </div>

              <div className="relative mx-auto w-full min-w-0">

                <div ref={cardRef} className="relative scroll-mt-6 rounded-3xl border border-[#e9e4d8] bg-white p-6 shadow-[0_12px_40px_rgba(31,45,34,0.07)] sm:p-7">
                  <div className="mb-4 flex items-center justify-between gap-4 text-sm font-bold uppercase tracking-wide text-[#687067]">
                    <span>Question {step + 1} of {total}</span>
                    <span className="text-primary">{current.category}</span>
                  </div>
                  <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-[#eeeae0]" role="progressbar" aria-label="Quiz progress" aria-valuenow={progress}>
                    <div className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none" style={{ width: `${progress}%` }} />
                  </div>
                  <h3 id="quiz-question" ref={questionRef} tabIndex={-1} className="max-w-lg font-headline-md text-2xl font-bold leading-tight text-[#14231a] sm:text-3xl">
                    {current.question}
                  </h3>
                  {current.hint && (
                    <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#5b625a]">
                      <Icon name="lightbulb" className="mt-0.5 text-[18px] text-primary" aria-hidden="true" />
                      {current.hint}
                    </p>
                  )}
                  <p className="mt-3 text-sm text-on-surface-variant">Choose one answer to continue.</p>
                  <div className="quiz-answer-grid mt-5" role="group" aria-labelledby="quiz-question">
                    {current.options.map((option, index) => <QuizOption key={option.title} option={option} index={index} selected={answers[step] === index} onSelect={() => selectOption(index)} />)}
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
          <div className="space-y-5">
            {/* Result summary - the quiz's own explanation of why these paths fit. */}
            <section
              aria-labelledby="quiz-result-title"
              className="relative overflow-hidden rounded-2xl bg-[#1a2614] px-5 py-6 text-white shadow-sm sm:px-8 sm:py-8"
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
                  className="mt-5 max-w-3xl break-words font-headline-lg text-[28px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[36px]"
                >
                  Your Next Chapter Starts Here.
                </h1>
                <p className="mt-3 max-w-2xl text-[15px] font-semibold text-white">{resultCopy.title}</p>
                <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-white/75">{resultCopy.desc}</p>
                <div className="mt-4 max-w-2xl rounded-xl border border-white/15 bg-white/5 p-3.5">
                  <p className="text-sm font-semibold text-white">
                    Your interest profile: {profileLabels}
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

            <details className="rounded-xl border border-[#e3e5dc] bg-white text-left">
              <summary className="cursor-pointer px-4 py-3.5 text-sm font-semibold text-[#1a2614]">
                How these results are calculated
              </summary>
              <div className="border-t border-[#e3e5dc] px-4 py-3.5 text-sm leading-relaxed text-on-surface-variant">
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
                <CardGridSkeleton count={3} className="grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]" />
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
              <div className="grid items-start gap-6 text-left lg:grid-cols-[15rem_minmax(0,1fr)]">
                <section aria-labelledby="suggested-fields-title">
                  <div className="mb-4 border-b border-[#e3e5dc] pb-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">Your results</p>
                    <h2 id="suggested-fields-title" className="mt-1 font-headline-md text-[20px] font-semibold text-[#1a2614]">
                      Explore fields
                    </h2>
                  <p className="mt-1 text-sm text-on-surface-variant">
                    {careerPaths.length === 1 ? '1 field matches' : `${careerPaths.length} fields match`} your answers
                  </p>
                  </div>
                  <ul className="space-y-2" aria-label="Career fields">
                    {careerPaths.map((path, index) => {
                      const active = path.id === selectedPathId
                      return (
                        <li key={path.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedPathId(path.id)}
                            aria-pressed={active}
                            className={`group flex min-h-[44px] w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                              active
                                ? 'border-[#1a2614] bg-[#1a2614] text-white shadow-sm'
                                : 'border-[#e3e5dc] bg-white text-[#1a2614] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm'
                            }`}
                          >
                            <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold ${
                              active ? 'bg-[#cfe6b4] text-[#1a2614]' : 'bg-[#f1f4ee] text-on-surface-variant'
                            }`}
                            >
                            {index + 1}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-[14px] font-semibold leading-snug">{path.title}</span>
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
                  className="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white"
                >
                  <div className="p-4 sm:p-6">
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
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
