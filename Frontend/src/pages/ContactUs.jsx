import { useState } from 'react'
import Icon from '../components/ui/Icon'
import PhotoHero from '../components/ui/PhotoHero'
import PhotoCard from '../components/ui/PhotoCard'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'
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
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
        <PhotoHero photo="office-woman-laptop" focus="50% 25%" title="Talk to us" text="Call, send a WhatsApp message or write below.">
          <a href="tel:+233535022447" className={primaryButton}><Icon name="call" className="text-[22px]" />Call</a>
          <a href="https://wa.me/233535022447" target="_blank" rel="noopener noreferrer" className={secondaryButton}><Icon name="chat" className="text-[22px] text-primary" />WhatsApp</a>
        </PhotoHero>
        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Section 1: Contact Form */}
          <div className="lg:col-span-7 rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.06)] md:p-8">
            <form className="space-y-md" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                <div className="space-y-xs">
                  <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="name">
                    Your name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="e.g. Kofi Mensah"
                    className="w-full bg-white border border-outline rounded-xl px-4 py-3.5 focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-all text-on-surface"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-xs">
                  <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="email">
                    Your email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    className="w-full bg-white border border-outline rounded-xl px-4 py-3.5 focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-all text-on-surface"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="space-y-xs">
                <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="message">
                  Your message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows="6"
                  placeholder="How can we help?"
                  className="w-full bg-white border border-outline rounded-xl px-4 py-3.5 focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-all text-on-surface"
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
                className={`${primaryButton} w-full md:w-auto`}
              >
                {(status === 'idle' || status === 'error') && (
                  <>
                    Send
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
                    Sent
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-5">
            <PhotoCard photo="guidance-counsellor" title="Need private help?" text="Our Help Centre is here for you." to="/help" icon="support_agent" className="flex-1" />
            <div className="rounded-3xl bg-[#f1f4ee] p-6 text-[16px]">
              <a href="mailto:deravee2602@gmail.com" className="flex items-center gap-3 break-all font-semibold text-primary"><Icon name="mail" className="text-[24px]" />deravee2602@gmail.com</a>
              <a href="https://www.google.com/maps?q=Kumasi,+Ghana" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 font-semibold text-primary"><Icon name="location_on" className="text-[24px]" />Kumasi, Ghana</a>
            </div>
          </div>
        </div>
    </div>
  )
}
