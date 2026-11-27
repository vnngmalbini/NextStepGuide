import { useState } from 'react'
import Icon from '../components/ui/Icon'
import Button from '../components/ui/Button'
import { submitContactMessage } from '../services/contactService'

// `website` is a honeypot: hidden from people, so only spam bots fill it in.
const INITIAL_FORM = { name: '', email: '', message: '', website: '' }
const MAX_MESSAGE_LENGTH = 5000

function firstServerError(error) {
  const data = error?.data
  if (!data || typeof data !== 'object') return null
  const first = Object.values(data).flat()[0]
  return typeof first === 'string' ? first : null
}

const CONTACT_DETAILS = [
  { icon: 'mail', label: 'Email Us', value: 'deravee2602@gmail.com', href: 'mailto:deravee2602@gmail.com' },
  { icon: 'call', label: 'Call Us', value: '053 502 2447', href: 'whatsapp://send?phone=233535022447' },
  { icon: 'location_on', label: 'Our Office', value: 'Kumasi, Ghana' },
]

export default function ContactUs() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [errorMessage, setErrorMessage] = useState('')
  const [sentTo, setSentTo] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    // Keep the confirmation visible until they start another message.
    if (status === 'sent') setStatus('idle')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    setErrorMessage('')
    try {
      await submitContactMessage(form)
      setSentTo(form.email)
      setStatus('sent')
      setForm(INITIAL_FORM)
    } catch (error) {
      // Show the server's own validation message (e.g. "Enter a valid email
      // address.") when there is one; otherwise a generic, friendly error.
      setErrorMessage(
        error?.status === 400 && firstServerError(error)
          ? firstServerError(error)
          : error?.status === 429
            ? "You've sent several messages recently. Please wait a little while, or email us directly."
            : 'Something went wrong sending your message. Please try again, or email us directly.',
      )
      setStatus('error')
    }
  }

  return (
    <>
      <div className="px-margin-mobile md:px-margin-desktop max-w-[1280px] mx-auto">
        {/* Hero Section */}
        <section className="py-lg text-center md:text-left">
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg mb-sm">
            Get in Touch
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
            Reach out to the NextStepGuide team for support, partnership, or questions. Every message is a step toward
            community growth.
          </p>
        </section>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter mb-xl">
          {/* Section 1: Contact Form */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl shadow-[0px_-4px_20px_rgba(13,31,8,0.05)] p-md md:p-lg">
            <form className="space-y-md" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                <div className="space-y-xs">
                  <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="name">
                    Name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="John Doe"
                    className="w-full bg-surface-container-low border-none rounded-lg p-md focus:ring-2 focus:ring-secondary-fixed transition-all text-on-surface"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-xs">
                  <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="hello@example.com"
                    className="w-full bg-surface-container-low border-none rounded-lg p-md focus:ring-2 focus:ring-secondary-fixed transition-all text-on-surface"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="space-y-xs">
                <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="message">
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows="6"
                  placeholder="How can we help you today?"
                  className="w-full bg-surface-container-low border-none rounded-lg p-md focus:ring-2 focus:ring-secondary-fixed transition-all text-on-surface"
                  value={form.message}
                  onChange={handleChange}
                  maxLength={MAX_MESSAGE_LENGTH}
                  required
                />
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
                <div className="p-md rounded-lg bg-error-container flex items-start gap-2" role="alert">
                  <Icon name="error" className="text-on-error-container text-[20px]" />
                  <p className="font-body-md text-body-md text-on-error-container">{errorMessage}</p>
                </div>
              )}
              {status === 'sent' && (
                <div className="p-md rounded-lg bg-secondary-container flex items-start gap-2" role="status">
                  <Icon name="check_circle" className="text-on-secondary-container text-[20px]" />
                  <p className="font-body-md text-body-md text-on-secondary-container">
                    Thank you! We&apos;ve received your message and will reply to {sentTo} as soon as possible.
                  </p>
                </div>
              )}
              <button
                type="submit"
                disabled={status === 'sending'}
                className={`w-full md:w-auto px-lg py-md rounded-lg font-label-lg flex items-center justify-center gap-sm active:scale-95 transition-all disabled:opacity-70 ${
                  status === 'sent'
                    ? 'bg-on-secondary-container text-white'
                    : 'bg-secondary text-on-secondary hover:opacity-90'
                }`}
              >
                {(status === 'idle' || status === 'error') && (
                  <>
                    Send Message
                    <Icon name="send" />
                  </>
                )}
                {status === 'sending' && (
                  <>
                    <Icon name="sync" className="animate-spin" />
                    Sending...
                  </>
                )}
                {status === 'sent' && (
                  <>
                    <Icon name="check_circle" />
                    Message Sent!
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Section 2: Contact Details & Support */}
          <div className="lg:col-span-5 flex flex-col gap-gutter">
            {/* Info Card */}
            <div className="bg-primary-container text-on-primary-container rounded-xl p-md md:p-lg space-y-lg relative overflow-hidden">
              <div className="relative z-10 space-y-lg">
                <h2 className="font-headline-sm text-headline-sm text-secondary-fixed">Contact Details</h2>
                <div className="space-y-md">
                  {CONTACT_DETAILS.map((detail) => {
                    const content = (
                      <>
                        <div className="w-12 h-12 rounded-full bg-on-primary-fixed-variant flex items-center justify-center text-secondary-fixed">
                          <Icon name={detail.icon} />
                        </div>
                        <div>
                          <p className="font-label-sm text-label-sm opacity-70">{detail.label}</p>
                          <p className="font-body-md text-body-md font-semibold">{detail.value}</p>
                        </div>
                      </>
                    )
                    return detail.href ? (
                      <a
                        className="flex items-center gap-md hover:opacity-80 transition-opacity"
                        key={detail.label}
                        href={detail.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {content}
                      </a>
                    ) : (
                      <div className="flex items-center gap-md" key={detail.label}>
                        {content}
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="absolute -right-10 -bottom-10 opacity-10">
                <Icon name="eco" className="text-[200px]" filled />
              </div>
            </div>

            {/* Section 3: Live Chat CTA */}
            <div className="bg-secondary-container text-on-secondary-container rounded-xl p-md md:p-lg shadow-sm border border-secondary/10 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-secondary text-on-secondary flex items-center justify-center mb-md rotate-3 hover:rotate-0 transition-transform">
                <Icon name="record_voice_over" className="text-4xl" />
              </div>
              <h2 className="font-headline-sm text-headline-sm mb-base">Anonymous Support</h2>
              <p className="font-body-md text-body-md mb-lg">
                Chat with the Help Centre AI without an account. Replies may be inaccurate; avoid sharing identifying or sensitive details. This service is not emergency support.
              </p>
              <Button to="/help" icon="forum" className="w-full !rounded-lg bg-primary text-on-primary hover:opacity-90">
                Launch Live Chat
              </Button>
            </div>
          </div>
        </div>

        {/* Map Section */}
        <section className="mb-xl">
          <div className="rounded-xl overflow-hidden h-[350px] shadow-sm relative group">
            <iframe
              className="w-full h-full border-0"
              title="Map of Kumasi, Ghana"
              loading="lazy"
              src="https://www.google.com/maps?q=Kumasi,+Ghana&output=embed"
            />
            <div className="absolute inset-0 bg-primary/20 group-hover:bg-transparent transition-all pointer-events-none" />
            <div className="absolute bottom-md left-md bg-surface p-md rounded-lg shadow-lg flex items-center gap-md">
              <div className="bg-secondary p-2 rounded-md">
                <Icon name="explore" className="text-on-secondary" />
              </div>
              <div>
                <h4 className="font-label-lg text-label-lg font-bold">NextStepGuide HQ</h4>
                <p className="font-label-sm text-label-sm text-on-surface-variant">Kumasi, Ghana</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
