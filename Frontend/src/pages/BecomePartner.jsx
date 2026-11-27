import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { submitPartnershipApplication } from '../services/partnerService'
import BackButton from '../components/ui/BackButton'

// `website` is a honeypot: hidden from people, so only spam bots fill it in.
const INITIAL_FORM = {
  fullName: '',
  phone: '',
  email: '',
  partnerType: '',
  organisationName: '',
  message: '',
  website: '',
}

const PARTNER_TYPES = [
  { value: 'individual', label: 'Individual', icon: 'person', hint: 'Partnering on your own' },
  { value: 'family', label: 'Family', icon: 'family_restroom', hint: 'Partnering as a household' },
  { value: 'ngo', label: 'NGO', icon: 'diversity_3', hint: 'On behalf of an organisation' },
]

// Backend field names -> form field names, for showing errors next to inputs.
const FIELD_MAP = {
  full_name: 'fullName',
  phone: 'phone',
  email: 'email',
  partner_type: 'partnerType',
  organisation_name: 'organisationName',
  message: 'message',
}

const inputClass =
  'w-full bg-surface-container-low border-none rounded-lg p-md focus:ring-2 focus:ring-secondary-fixed transition-all text-on-surface'
const labelClass = 'font-label-lg text-label-lg text-on-surface-variant'

function fieldErrorsFrom(error) {
  const data = error?.data
  if (!data || typeof data !== 'object') return {}
  return Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => FIELD_MAP[key])
      .map(([key, value]) => [FIELD_MAP[key], [value].flat()[0]]),
  )
}

function FieldError({ message }) {
  if (!message) return null
  return <p className="font-label-sm text-label-sm text-error">{message}</p>
}

export default function BecomePartner() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [errorMessage, setErrorMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const isNgo = form.partnerType === 'ngo'

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.partnerType) {
      setFieldErrors({ partnerType: 'Please choose individual, family or NGO.' })
      return
    }
    setStatus('sending')
    setErrorMessage('')
    setFieldErrors({})
    try {
      await submitPartnershipApplication({ ...form, organisationName: isNgo ? form.organisationName : '' })
      setStatus('sent')
    } catch (error) {
      const errors = error?.status === 400 ? fieldErrorsFrom(error) : {}
      setFieldErrors(errors)
      setErrorMessage(
        Object.keys(errors).length
          ? 'Please check the highlighted fields.'
          : error?.status === 429
            ? "You've sent several requests recently. Please wait a little while, or email us directly."
            : 'Something went wrong sending your request. Please try again, or email us at deravee2602@gmail.com.',
      )
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div className="mx-auto max-w-xl px-margin-mobile py-xl text-center md:px-margin-desktop">
        <span className="mx-auto mb-md flex h-16 w-16 items-center justify-center rounded-full bg-secondary-container">
          <Icon name="check_circle" className="text-[36px] text-on-secondary-container" />
        </span>
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg">
          Thank you, {form.fullName.split(' ')[0]}!
        </h1>
        <p className="mt-sm font-body-lg text-body-lg text-on-surface-variant">
          We&apos;ve received your partnership request. Someone from the NextStepGuide team will reach out to you at{' '}
          {form.email} or {form.phone} soon.
        </p>
        <Link
          to="/partners"
          className="mt-lg inline-flex items-center gap-1.5 font-label-md text-label-md text-primary hover:underline"
        >
          See our partners
          <Icon name="arrow_forward" className="text-[16px]" />
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[880px] px-margin-mobile md:px-margin-desktop">
      <section className="py-lg">
        <BackButton
          to="/partners"
          className="mb-sm inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant hover:text-primary"
        >
          Our partners
        </BackButton>
        <h1 className="mb-sm font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg">
          Become a partner
        </h1>
        <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
          Tell us a little about yourself and we&apos;ll get in touch to talk about how you can support young people
          through NextStepGuide.
        </p>
      </section>

      <form
        className="mb-xl space-y-md rounded-xl bg-surface-container-lowest p-md shadow-[0px_-4px_20px_rgba(13,31,8,0.05)] md:p-lg"
        onSubmit={handleSubmit}
      >
        <fieldset className="space-y-xs">
          <legend className={`${labelClass} mb-xs`}>I am partnering as</legend>
          <div className="grid grid-cols-1 gap-sm sm:grid-cols-3">
            {PARTNER_TYPES.map((type) => {
              const selected = form.partnerType === type.value
              return (
                <label
                  key={type.value}
                  className={`flex cursor-pointer items-center gap-sm rounded-lg border-2 p-md transition-all focus-within:ring-2 focus-within:ring-secondary-fixed ${
                    selected ? 'border-secondary bg-secondary-container/60' : 'border-transparent bg-surface-container-low'
                  }`}
                >
                  <input
                    type="radio"
                    name="partnerType"
                    value={type.value}
                    checked={selected}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <Icon name={type.icon} className={selected ? 'text-secondary' : 'text-on-surface-variant'} />
                  <span>
                    <span className="block font-label-lg text-label-lg text-on-surface">{type.label}</span>
                    <span className="block font-label-sm text-label-sm text-on-surface-variant">{type.hint}</span>
                  </span>
                </label>
              )
            })}
          </div>
          <FieldError message={fieldErrors.partnerType} />
        </fieldset>

        {isNgo && (
          <div className="space-y-xs">
            <label className={labelClass} htmlFor="organisationName">
              NGO name
            </label>
            <input
              id="organisationName"
              name="organisationName"
              type="text"
              placeholder="e.g. Hope for Ghana Foundation"
              className={inputClass}
              value={form.organisationName}
              onChange={handleChange}
              required
            />
            <FieldError message={fieldErrors.organisationName} />
          </div>
        )}

        <div className="space-y-xs">
          <label className={labelClass} htmlFor="fullName">
            {isNgo ? 'Contact person’s full name' : 'Full name'}
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Ama Mensah"
            className={inputClass}
            value={form.fullName}
            onChange={handleChange}
            maxLength={120}
            required
          />
          <FieldError message={fieldErrors.fullName} />
        </div>

        <div className="grid grid-cols-1 gap-md md:grid-cols-2">
          <div className="space-y-xs">
            <label className={labelClass} htmlFor="phone">
              Phone number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="024 123 4567"
              className={inputClass}
              value={form.phone}
              onChange={handleChange}
              required
            />
            <FieldError message={fieldErrors.phone} />
          </div>
          <div className="space-y-xs">
            <label className={labelClass} htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="hello@example.com"
              className={inputClass}
              value={form.email}
              onChange={handleChange}
              required
            />
            <FieldError message={fieldErrors.email} />
          </div>
        </div>

        <div className="space-y-xs">
          <label className={labelClass} htmlFor="message">
            How would you like to help? <span className="opacity-70">(optional)</span>
          </label>
          <textarea
            id="message"
            name="message"
            rows="4"
            placeholder="e.g. sponsoring students, mentoring, funding a programme..."
            className={inputClass}
            value={form.message}
            onChange={handleChange}
            maxLength={3000}
          />
          <FieldError message={fieldErrors.message} />
        </div>

        {/* Honeypot - visually hidden and skipped by keyboard/screen readers. */}
        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
          <label htmlFor="website">Leave this field empty</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={handleChange}
          />
        </div>

        {status === 'error' && (
          <div className="flex items-start gap-2 rounded-lg bg-error-container p-md" role="alert">
            <Icon name="error" className="text-[20px] text-on-error-container" />
            <p className="font-body-md text-body-md text-on-error-container">{errorMessage}</p>
          </div>
        )}

        <p className="font-body-md text-body-md text-on-surface-variant">
          If your request is approved, your {isNgo ? 'NGO’s name' : 'name'} will be listed on our Partners page.
          Your phone number and email are never shown.
        </p>

        <button
          type="submit"
          disabled={status === 'sending'}
          className="flex w-full items-center justify-center gap-sm rounded-lg bg-secondary px-lg py-md font-label-lg text-on-secondary transition-all hover:opacity-90 active:scale-95 disabled:opacity-70 md:w-auto"
        >
          {status === 'sending' ? (
            <>
              <Icon name="sync" className="animate-spin" />
              Sending...
            </>
          ) : (
            <>
              Send request
              <Icon name="send" />
            </>
          )}
        </button>
      </form>
    </div>
  )
}
