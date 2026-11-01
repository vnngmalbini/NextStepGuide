import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/ui/Icon'

/**
 * Who can apply for a form sponsorship, plus a quick self-check. Every
 * route into a sponsorship application passes through here first; when it
 * was reached from a specific form (?form=<id>), qualifying continues
 * straight to that form's application.
 *
 * The checker runs entirely in the browser - nothing is sent or saved.
 */
const MAX_AGGREGATE = 15
const BEST_AGGREGATE = 6
const WORST_AGGREGATE = 54

const REQUIREMENTS = [
  {
    icon: 'school',
    title: 'Academic excellence',
    points: [
      <>
        WASSCE aggregate of <strong className="font-semibold text-on-surface">{MAX_AGGREGATE} or better</strong> (best
        six subjects)
      </>,
      'Credit (A1-C6) in Core English and Core Mathematics',
      'Results must be from your most recent sitting',
    ],
  },
  {
    icon: 'home',
    title: 'Genuine financial need',
    points: [
      'Your family cannot afford the application form fee',
      'You are not already receiving a scholarship that covers it',
      'You will explain your situation in a short personal statement',
    ],
  },
  {
    icon: 'task',
    title: 'Documents to prepare',
    points: [
      'WASSCE results slip or certificate',
      'A valid ID (Ghana Card, passport or school ID)',
      'A recommendation from a teacher, head teacher or community leader',
    ],
  },
]

const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

function YesNo({ name, label, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 font-label-lg text-label-lg text-on-surface">{label}</legend>
      <div className="grid grid-cols-2 gap-3">
        {['yes', 'no'].map((option) => {
          const selected = value === option
          return (
            <button
              key={option}
              type="button"
              name={name}
              aria-pressed={selected}
              onClick={() => onChange(option)}
              className={`h-12 rounded-xl border font-label-lg text-label-lg capitalize transition-colors ${FOCUS_RING} ${
                selected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary'
              }`}
            >
              {option}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function evaluate({ aggregate, credits, canAfford }) {
  const agg = Number(aggregate)
  const aggregateValid = aggregate !== '' && Number.isInteger(agg) && agg >= BEST_AGGREGATE && agg <= WORST_AGGREGATE
  if (aggregate !== '' && !aggregateValid) return { status: 'invalid' }
  if (!aggregateValid || !credits || !canAfford) return { status: 'incomplete' }

  const reasons = []
  if (agg > MAX_AGGREGATE) reasons.push(`Your aggregate needs to be ${MAX_AGGREGATE} or better.`)
  if (credits === 'no') reasons.push('You need a credit (A1-C6) in Core English and Core Mathematics.')
  if (canAfford === 'yes') reasons.push('Sponsorship is reserved for families who cannot afford the form fee.')
  return reasons.length ? { status: 'not-eligible', reasons } : { status: 'eligible' }
}

function Result({ result, applyTo, applyLabel }) {
  if (result.status === 'incomplete') {
    return (
      <p className="rounded-xl bg-surface-container px-4 py-3.5 text-body-md text-on-surface-variant">
        Answer all three questions to see your result.
      </p>
    )
  }
  if (result.status === 'invalid') {
    return (
      <p className="rounded-xl bg-error-container px-4 py-3.5 text-body-md text-on-error-container">
        Enter an aggregate between {BEST_AGGREGATE} and {WORST_AGGREGATE}.
      </p>
    )
  }
  if (result.status === 'eligible') {
    return (
      <div className="rounded-xl bg-primary/10 p-4">
        <p className="mb-1 flex items-center gap-2 font-label-lg text-base font-semibold text-on-primary-fixed-variant">
          <Icon name="check_circle" className="text-xl" filled aria-hidden="true" />
          You look eligible
        </p>
        <p className="mb-4 text-body-md text-on-surface-variant">
          Have your documents ready, then start your application.
        </p>
        <Link
          to={applyTo}
          className={`flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-on-primary-fixed-variant ${FOCUS_RING}`}
        >
          {applyLabel}
          <Icon name="arrow_forward" className="text-lg" aria-hidden="true" />
        </Link>
      </div>
    )
  }
  return (
    <div className="rounded-xl bg-surface-container p-4">
      <p className="mb-2 flex items-center gap-2 font-label-lg text-base font-semibold text-on-surface">
        <Icon name="info" className="text-xl text-on-surface-variant" aria-hidden="true" />
        You may not qualify yet
      </p>
      <ul className="mb-3 list-disc space-y-1 pl-5 text-body-md text-on-surface-variant">
        {result.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      <p className="text-body-md text-on-surface-variant">
        You could still{' '}
        <Link to="/scholarships" className="font-label-md text-primary hover:underline">
          explore scholarships
        </Link>{' '}
        or{' '}
        <Link to="/help" className="font-label-md text-primary hover:underline">
          ask the Help Centre
        </Link>
        .
      </p>
    </div>
  )
}

export default function SponsorshipEligibility() {
  const [searchParams] = useSearchParams()
  const formId = searchParams.get('form')
  const [answers, setAnswers] = useState({ aggregate: '', credits: null, canAfford: null })
  const result = evaluate(answers)

  const setAnswer = (key) => (value) => setAnswers((prev) => ({ ...prev, [key]: value }))

  const applyTo = formId ? `/sponsorship?form=${formId}` : '/forms'
  const applyLabel = formId ? 'Continue to application' : 'Browse forms to apply'

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-lg md:px-margin-desktop">
      <nav aria-label="Breadcrumb" className="mb-6 font-label-md text-label-md text-on-surface-variant">
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/sponsorship" className="hover:text-primary hover:underline">
              Sponsorship
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-on-surface">
            Eligibility
          </li>
        </ol>
      </nav>

      <header className="mb-8 max-w-3xl">
        <p className="mb-2 font-label-sm text-label-sm uppercase tracking-widest text-primary">Who can apply</p>
        <h1 className="mb-3 font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">
          Sponsorship is for brilliant students who need support
        </h1>
        <p className="text-body-lg text-on-surface-variant">
          NextStepGuide sponsors cover application form fees for students with strong WASSCE results whose families cannot
          afford the cost. Check the requirements below, then confirm you qualify before you apply.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <div className="min-w-0">
          <ol className="space-y-4">
            {REQUIREMENTS.map((req, i) => (
              <li
                key={req.title}
                className="flex gap-4 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5 sm:gap-5 sm:p-6"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon name={req.icon} className="text-xl" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="mb-2 font-label-lg text-base font-semibold text-on-surface sm:text-lg">
                    {i + 1}. {req.title}
                  </h2>
                  <ul className="list-disc space-y-1 pl-5 text-body-md text-on-surface-variant marker:text-on-surface-variant">
                    {req.points.map((point, j) => (
                      <li key={j}>{point}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-label-md text-on-surface-variant">
            Every application is reviewed by the NextStepGuide team. Your details are kept confidential and shared only with
            the sponsor who covers your fee.
          </p>
        </div>

        <section
          aria-labelledby="qualify-title"
          className="rounded-3xl border border-primary/60 bg-surface-container-lowest p-5 shadow-sm sm:p-6 lg:sticky lg:top-24"
        >
          <h2 id="qualify-title" className="font-headline-sm text-headline-sm text-on-surface">
            Check if you qualify
          </h2>
          <p className="mb-5 text-label-md text-on-surface-variant">Takes 30 seconds. Nothing is saved.</p>

          <div className="space-y-5">
            <div>
              <label htmlFor="aggregate" className="mb-2 block font-label-lg text-label-lg text-on-surface">
                Your WASSCE aggregate
              </label>
              <input
                id="aggregate"
                type="number"
                inputMode="numeric"
                min={BEST_AGGREGATE}
                max={WORST_AGGREGATE}
                placeholder="e.g. 12"
                value={answers.aggregate}
                onChange={(e) => setAnswer('aggregate')(e.target.value.trim())}
                aria-describedby="aggregate-hint"
                className="h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-body-md text-on-surface outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <p id="aggregate-hint" className="mt-1.5 text-label-md text-on-surface-variant">
                Best six subjects. {BEST_AGGREGATE} is the highest possible score.
              </p>
            </div>

            <YesNo
              name="credits"
              label="Credit (A1-C6) in Core English and Maths?"
              value={answers.credits}
              onChange={setAnswer('credits')}
            />
            <YesNo
              name="canAfford"
              label="Can your family afford the form fee?"
              value={answers.canAfford}
              onChange={setAnswer('canAfford')}
            />

            <div aria-live="polite">
              <Result result={result} applyTo={applyTo} applyLabel={applyLabel} />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
