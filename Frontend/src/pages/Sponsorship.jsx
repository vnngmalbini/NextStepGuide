import SafeImage from '../components/ui/SafeImage'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useAuth } from '../context/AuthContext'
import { apiGet, apiPost, ApiError } from '../services/apiClient'
import { DetailSkeleton } from '../components/ui/Skeleton'
import BackButton from '../components/ui/BackButton'

const INITIAL_FORM = {
  contactDetails: '',
  academicProfile: '',
  reason: '',
  terms: false,
}

const STEPS = [
  {
    icon: 'search',
    title: 'Find your form',
    body: 'Browse the Forms Marketplace and pick the application form you need help paying for.',
  },
  {
    icon: 'description',
    title: 'Apply for sponsorship',
    body: 'Choose "Apply for Sponsorship" on that form. Tell us about your academic background and why you need support.',
  },
  {
    icon: 'verified_user',
    title: 'A sponsor pays the fee',
    body: 'A vetted sponsor reviews your request and covers the form fee directly. No money passes through you.',
  },
]

const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

export default function Sponsorship() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const formId = searchParams.get('form')
  const isEligibilityView = !formId
  const { isLoggedIn, user, loading: authLoading } = useAuth()

  const [applicationForm, setApplicationForm] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [submitted, setSubmitted] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [story, setStory] = useState(null)

  useEffect(() => {
    if (!formId) return
    apiGet(`/application-forms/${formId}/`)
      .then(setApplicationForm)
      .catch(() => setLoadError('Could not load this application form.'))
  }, [formId])

  useEffect(() => {
    if (!formId) return
    apiGet('/stories/')
      .then((data) => {
        const stories = data.results ?? data
        if (stories.length > 0) setStory(stories[Math.floor(Math.random() * stories.length)])
      })
      .catch(() => {})
  }, [formId])

  useEffect(() => {
    if (!submitted) return undefined
    const timer = setTimeout(() => setModalVisible(true), 10)
    return () => clearTimeout(timer)
  }, [submitted])

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setModalVisible(false)
        setSubmitted(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (authLoading) return null
  if (!isLoggedIn && !isEligibilityView) return <Navigate to="/login" replace />
  if (isLoggedIn && user.role !== 'youth' && !isEligibilityView) {
    return (
      <>
        <div className="min-h-[60vh] flex items-center justify-center px-margin-mobile text-center">
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-md">
            Only youth accounts can request form sponsorships. If you'd like to fund a request instead, visit the
            donor dashboard.
          </p>
        </div>
      </>
    )
  }

  function handleChange(e) {
    const { id, value, type, checked } = e.target
    setFormData((prev) => ({ ...prev, [id]: type === 'checkbox' ? checked : value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    setErrorMessage('')
    setSubmitting(true)
    try {
      // Academic background and reason are stored privately for administrator review.
      await apiPost('/form-sponsorships/', { form: formId, supporting_information: `Academic background: ${formData.academicProfile}\nReason: ${formData.reason}`, contact_details: formData.contactDetails || user.email })
      setSubmitted(true)
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const sponsorLink = isLoggedIn && user.role === 'donor' ? '/dashboard/donor/sponsorships' : '/signup'

  function handleReturnToDashboard() {
    setModalVisible(false)
    setSubmitted(false)
    setFormData(INITIAL_FORM)
    navigate('/')
  }

  return (
    <>
      <div className="mx-auto max-w-7xl space-y-xl px-margin-mobile py-lg md:px-margin-desktop">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-on-primary-fixed-variant px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="relative z-10 max-w-xl">
            <p className="mb-3 font-label-sm text-label-sm uppercase tracking-widest text-inverse-primary">
              Form sponsorship
            </p>
            <h1 className="mb-3 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg">
              {isEligibilityView ? 'Empowering your dreams' : 'Sponsorship application'}
            </h1>
            <p className="text-body-lg text-white/85">
              {isEligibilityView
                ? "Don't let the cost of a form stop your future. Our sponsors are here to help students with potential."
                : 'Tell us about yourself so a vetted sponsor can review your request and cover the form fee.'}
            </p>
            {isEligibilityView && (
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/sponsorship/eligibility"
                  className={`inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 font-label-lg text-label-lg text-on-primary-fixed-variant transition-colors hover:bg-white/90 ${FOCUS_RING} focus-visible:outline-white`}
                >
                  Browse forms to apply
                  <Icon name="arrow_forward" className="text-lg" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className={`inline-flex h-11 items-center rounded-full border border-white/40 px-5 font-label-lg text-label-lg text-white transition-colors hover:bg-white/10 ${FOCUS_RING} focus-visible:outline-white`}
                >
                  How it works
                </a>
              </div>
            )}
          </div>
          <div
            className="pointer-events-none absolute right-10 top-1/2 hidden h-40 w-40 -translate-y-1/2 items-center justify-center rounded-full bg-white/5 md:flex lg:right-16"
            aria-hidden="true"
          >
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/10">
              <Icon name="volunteer_activism" className="text-5xl text-inverse-primary" />
            </div>
          </div>
        </section>

        {isEligibilityView ? (
          <>
            {/* How it works */}
            <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-24">
              <h2 id="how-it-works-title" className="font-headline-sm text-headline-sm text-on-surface">
                How sponsorship works
              </h2>
              <p className="mb-6 text-body-md text-on-surface-variant">
                Three steps from finding a form to having the fee covered.
              </p>
              <ol className="grid gap-4 md:grid-cols-3">
                {STEPS.map((step, i) => (
                  <li
                    key={step.title}
                    className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-6"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon name={step.icon} className="text-xl" aria-hidden="true" />
                      </span>
                      <span className="font-label-md text-label-md text-on-surface-variant" aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h3 className="mb-2 font-label-lg text-base font-semibold text-on-surface">{step.title}</h3>
                    <p className="text-body-md text-on-surface-variant">{step.body}</p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Apply CTA */}
            <section className="flex flex-col gap-5 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <h2 className="mb-1 font-headline-sm text-headline-sm text-on-surface">Ready to apply?</h2>
                <p className="text-body-md text-on-surface-variant">
                  Start by finding the form you need. You can request sponsorship in a few minutes.
                </p>
              </div>
              <Link
                to="/sponsorship/eligibility"
                className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-primary px-6 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-on-primary-fixed-variant sm:self-auto ${FOCUS_RING} focus-visible:outline-primary`}
              >
                Browse forms to apply
                <Icon name="arrow_forward" className="text-lg" aria-hidden="true" />
              </Link>
            </section>

            {/* Sponsor CTA */}
            <section className="flex flex-col gap-5 rounded-2xl bg-primary/10 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <h2 className="mb-1 font-headline-sm text-headline-sm text-on-primary-fixed-variant">
                  Want to sponsor a student?
                </h2>
                <p className="text-body-md text-on-surface-variant">
                  Cover a form fee for a student with potential and help them take the next step.
                </p>
              </div>
              <Link
                to={sponsorLink}
                className={`inline-flex h-12 shrink-0 items-center justify-center self-start rounded-full border border-on-primary-fixed-variant px-6 font-label-lg text-label-lg text-on-primary-fixed-variant transition-colors hover:bg-on-primary-fixed-variant hover:text-white sm:self-auto ${FOCUS_RING} focus-visible:outline-primary`}
              >
                Become a sponsor
              </Link>
            </section>
          </>
        ) : (
          <div className="mx-auto max-w-3xl">
            <div className="rounded-3xl border border-outline-variant/40 bg-surface-container-lowest p-5 sm:p-8">
              <form className="space-y-gutter" onSubmit={handleSubmit}>
                <div className="bg-secondary-container/25 rounded-xl p-md border border-secondary/20 text-left">
                  <div className="flex items-start gap-3">
                    <Icon name="fact_check" className="text-secondary text-2xl shrink-0" />
                    <div>
                      <h2 className="font-headline-sm text-headline-sm text-on-surface">Eligibility reminder</h2>
                      <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                        Before submitting, confirm that you need help with an official form, can provide accurate academic details, and can explain your financial need. Requests are reviewed individually.
                      </p>
                    </div>
                  </div>
                </div>
                {/* Header Information */}
                <div className="border-b border-outline-variant pb-md">
                  <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
                    <Icon name="assignment" className="text-secondary" />
                    Your details
                  </h2>
                  <p className="font-label-sm text-label-sm text-on-surface-variant mt-1">
                    Please provide accurate details to help our reviewers understand your situation.
                  </p>
                </div>

                {errorMessage && (
                  <div className="p-md rounded-lg bg-error-container flex items-start gap-2">
                    <span className="material-symbols-outlined text-on-error-container text-[20px]">error</span>
                    <p className="font-body-md text-body-md text-on-error-container">{errorMessage}</p>
                  </div>
                )}

                {/* Selected form context */}
                <div className="space-y-xs">
                  <span className="font-label-lg text-label-lg text-on-surface-variant">Applying for</span>
                  {loadError ? (
                    <p className="text-error font-label-md text-label-md">{loadError}</p>
                  ) : !applicationForm ? (
                    <DetailSkeleton />
                  ) : (
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-surface-container-low border border-outline-variant/30">
                      <Icon name="account_balance" className="text-secondary" />
                      <div>
                        <p className="font-label-lg text-label-lg text-on-surface">{applicationForm.title}</p>
                        <p className="font-label-sm text-label-sm text-on-surface-variant">
                          {applicationForm.institution?.name}
                          {applicationForm.price_ghs !== null && applicationForm.price_ghs !== undefined
                            ? ` · GHS ${Number(applicationForm.price_ghs).toFixed(2)}`
                            : ' · Fee to be confirmed with sponsor'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Grid for inputs */}
                <div className="grid grid-cols-1 gap-gutter">
                  {/* Academic Profile */}
                  <div className="space-y-xs">
                    <label className="block mb-4">Private contact details (administrators only)<input required name="contactDetails" value={formData.contactDetails} onChange={e=>setFormData({...formData, contactDetails:e.target.value})} className="w-full border rounded-xl p-3" placeholder="Phone or email for application follow-up" /></label>
                    <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="academicProfile">
                      Academic Profile (WASSCE Grades)
                    </label>
                    <div className="relative">
                      <Icon name="school" className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" />
                      <input
                        id="academicProfile"
                        type="text"
                        required
                        placeholder="e.g. 7As, 2Bs in WASSCE 2023"
                        value={formData.academicProfile}
                        onChange={handleChange}
                        className="w-full pl-12 pr-4 py-3 rounded-lg border border-outline-variant focus:border-secondary-fixed focus:ring-2 focus:ring-secondary-fixed/20 bg-surface outline-none transition-all font-body-md text-body-md"
                      />
                    </div>
                  </div>

                  {/* Reason for Need */}
                  <div className="space-y-xs">
                    <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="reason">
                      Reason for Need
                    </label>
                    <textarea
                      id="reason"
                      rows={4}
                      required
                      placeholder="Tell us why you need this sponsorship and your career goals..."
                      value={formData.reason}
                      onChange={handleChange}
                      className="w-full p-4 rounded-lg border border-outline-variant focus:border-secondary-fixed focus:ring-2 focus:ring-secondary-fixed/20 bg-surface outline-none transition-all font-body-md text-body-md"
                    />
                    <p className="text-xs text-on-surface-variant/70 italic">
                      Maximum 500 words. Focus on your financial constraints and passion for learning.
                    </p>
                  </div>
                </div>

                {/* Terms */}
                <div className="flex items-start gap-3 p-4 rounded-lg bg-surface-container-low border border-outline-variant/30">
                  <input
                    id="terms"
                    type="checkbox"
                    required
                    checked={formData.terms}
                    onChange={handleChange}
                    className="mt-1 rounded border-outline-variant text-secondary focus:ring-secondary"
                  />
                  <label className="font-label-sm text-label-sm text-on-surface-variant" htmlFor="terms">
                    I certify that the information provided is true. I understand that misrepresentation will lead
                    to immediate disqualification and potential blacklisting from future NextStepGuide programs.
                  </label>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col md:flex-row gap-4 pt-4">
                  <button
                    type="submit"
                    disabled={submitting || !applicationForm}
                    className="group flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-on-primary-fixed-variant disabled:opacity-70"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                    <Icon name="send" className="group-hover:translate-x-1 transition-transform" />
                  </button>
                  <BackButton
                    to="/forms"
                    className="flex h-12 items-center justify-center rounded-full border border-outline px-6 font-label-lg text-label-lg text-on-surface-variant transition-colors hover:bg-surface-variant/50 md:w-auto"
                  >
                    Back
                  </BackButton>
                </div>
              </form>
            </div>

            {/* Testimonial/Side Note Card */}
            <div className={`mt-lg grid grid-cols-1 gap-gutter ${story ? 'md:grid-cols-2' : ''}`}>
              {story && (
                <div className="bg-secondary/10 p-md rounded-xl flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 bg-secondary-container flex items-center justify-center">
                    {story.photo ? (
                      <SafeImage className="w-full h-full object-contain" alt={story.title} src={story.photo} loading="lazy" decoding="async" />
                    ) : (
                      <Icon name="person" className="text-secondary text-2xl" />
                    )}
                  </div>
                  <div>
                    <p className="font-body-md text-on-surface italic line-clamp-3">&quot;{story.narrative}&quot;</p>
                    {story.speaker_name && (
                      <p className="font-label-sm text-secondary font-bold">{story.speaker_name}</p>
                    )}
                  </div>
                </div>
              )}
              <div className="bg-surface-container-high p-md rounded-xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-secondary">
                  <Icon name="verified_user" filled />
                </div>
                <div>
                  <h4 className="font-label-lg text-label-lg text-on-surface">Share only what is needed</h4>
                  <p className="font-label-sm text-on-surface-variant">
                    Your request is processed by the platform team. Avoid including sensitive personal details. Sponsorship is subject to review and available funding.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Success Modal */}
      {submitted && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-margin-mobile">
          <div className="absolute inset-0 bg-inverse-surface/60 backdrop-blur-sm" />
          <div
            className={`relative bg-surface rounded-xl p-lg max-w-[500px] w-full text-center shadow-2xl transition-all duration-300 ${
              modalVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
            }`}
          >
            <div className="w-20 h-20 bg-secondary-container text-on-secondary-container rounded-full flex items-center justify-center mx-auto mb-md">
              <Icon name="check_circle" className="text-[48px]" filled />
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">Application Received!</h3>
            <p className="font-body-md text-on-surface-variant mb-lg">
              Your sponsorship request has been submitted successfully. We will review your profile and notify you
              via email within 3-5 business days.
            </p>
            <button
              onClick={handleReturnToDashboard}
              className="w-full bg-secondary text-on-secondary py-3 px-6 rounded-lg font-label-lg text-label-lg hover:shadow-lg transition-shadow"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      )}
    </>
  )
}
