import PhotoHero from '../components/ui/PhotoHero'
import { primaryButton } from '../components/ui/buttonStyles'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../services/apiClient'
import { initializeDonation, loadPaystackScript, verifyDonation } from '../services/donationService'

const QUICK_AMOUNTS = [20, 50, 100, 200, 500]

export default function Donate() {
  const { user } = useAuth()
  const location = useLocation()
  const paymentCompleted = useRef(false)
  const [amount, setAmount] = useState(50)
  const [customAmount, setCustomAmount] = useState('')
  const [donorName, setDonorName] = useState(user?.fullName || '')
  const [donorEmail, setDonorEmail] = useState(user?.email || '')
  const [status, setStatus] = useState('idle') // idle | processing | success | failed
  const [error, setError] = useState('')

  const selectedAmount = customAmount ? Number(customAmount) : amount

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const payment = params.get('payment')
    const reference = sessionStorage.getItem('nextstepguide_payment_reference')
    if (payment !== 'success' || !reference) return
    let cancelled = false
    setStatus('processing')
    verifyDonation(reference).then((donation) => {
      if (cancelled) return
      if (donation.status !== 'success') {
        setStatus('idle')
        setError('Payment has not been confirmed. Check your transaction reference with support before trying again.')
        return
      }
      setAmount(Number(donation.amount))
      setCustomAmount('')
      setStatus('success')
      sessionStorage.removeItem('nextstepguide_payment_reference')
      sessionStorage.removeItem('nextstepguide_payment_amount')
    }).catch(() => {
      if (cancelled) return
      setStatus('idle')
      setError('We could not confirm your payment. Contact support with your transaction reference before paying again.')
    })
    return () => { cancelled = true }
  }, [location.search])

  function handleQuickAmount(value) {
    setAmount(value)
    setCustomAmount('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!donorEmail.trim()) {
      setError('Please enter your email address.')
      return
    }
    if (!selectedAmount || selectedAmount <= 0) {
      setError('Please enter a valid donation amount.')
      return
    }

    setStatus('processing')
    try {
      const donation = await initializeDonation({
        donorName: donorName.trim(),
        donorEmail: donorEmail.trim(),
        amount: selectedAmount,
      })

      await loadPaystackScript()

      const handler = window.PaystackPop.setup({
        key: donation.public_key,
        email: donation.donor_email,
        amount: Math.round(Number(donation.amount) * 100), // pesewas
        currency: 'GHS',
        ref: donation.reference,
        callback: (response) => {
          paymentCompleted.current = true
          sessionStorage.setItem('nextstepguide_payment_reference', response.reference)
          sessionStorage.setItem('nextstepguide_payment_amount', String(selectedAmount))
          window.location.replace('/donate?payment=success')
        },
        onClose: () => {
          if (paymentCompleted.current) return
          setStatus((current) => (current === 'processing' ? 'idle' : current))
          // The popup was closed without completing payment - verify anyway
          // so the backend resolves this reference to "failed" instead of
          // leaving it "pending" forever (Paystack reports it as not
          // successful, since no payment was actually completed).
          verifyDonation(donation.reference).catch(() => {})
        },
      })
      handler.openIframe()
    } catch (err) {
      setStatus('idle')
      setError(err instanceof ApiError ? err.message : 'Could not start your donation. Please try again.')
    }
  }

  if (status === 'success') {
    return (
      <>
        <div className="min-h-[70vh] flex items-center justify-center px-margin-mobile">
          <div className="max-w-xl w-full text-center bg-surface-container-lowest border border-outline-variant/20 rounded-2xl p-8 md:p-10 shadow-sm">
            <div className="w-14 h-14 mx-auto bg-primary-container text-on-primary-container rounded-full flex items-center justify-center mb-5">
              <Icon name="check" className="text-2xl" filled />
            </div>
            <p className="font-label-sm text-caption uppercase tracking-[0.12em] text-primary mb-2">Payment received</p>
            <h2 className="font-headline-md text-headline-md text-on-surface mb-3">
              Your donation was submitted successfully.
            </h2>
            <div className="inline-flex items-center gap-2 rounded-full bg-secondary-container px-4 py-2 mb-5">
              <Icon name="check_circle" className="text-primary" filled />
              <span className="font-label-md text-label-md text-on-secondary-container">GHS {Number(selectedAmount).toFixed(2)} · Paystack</span>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto mb-8">
              Thank you for supporting NextStepGuide. Your payment has been confirmed and your donation recorded.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3">
              <Link to="/" className="h-12 flex-1 px-6 rounded-full bg-primary text-on-primary font-label-md inline-flex items-center justify-center gap-2 whitespace-nowrap">
                Return home
                <Icon name="arrow_forward" />
              </Link>
              <button
                onClick={() => {
                  setStatus('idle')
                  setCustomAmount('')
                  paymentCompleted.current = false
                }}
                className="h-12 flex-1 px-6 rounded-full border border-outline text-on-surface-variant font-label-md inline-flex items-center justify-center gap-2 hover:bg-surface-container whitespace-nowrap"
              >
                Make another donation
              </button>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <PhotoHero photo="pupils-laptop" focus="50% 30%" title="Help a student" text="Your gift helps pay for forms, school and mentors." stacked className="lg:min-h-[600px]" />
          <div className="rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.06)] md:p-8">
            <form className="space-y-md" onSubmit={handleSubmit}>
              {status === 'failed' && (
                <div className="p-md rounded-lg bg-error-container flex items-start gap-2">
                  <Icon name="error" className="text-on-error-container" />
                  <p className="font-body-md text-body-md text-on-error-container">
                    Your payment could not be confirmed. If you were charged, please contact us. Otherwise, feel
                    free to try again.
                  </p>
                </div>
              )}
              {error && (
                <div className="p-md rounded-lg bg-error-container">
                  <p className="font-body-md text-body-md text-on-error-container">{error}</p>
                </div>
              )}

              <div className="space-y-xs">
                <p className="text-[20px] font-bold text-[#14231a]">How much?</p>
                <div className="grid grid-cols-2 gap-2.5 pb-1 sm:grid-cols-3">
                  {QUICK_AMOUNTS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleQuickAmount(value)}
                      aria-pressed={!customAmount && amount === value}
                      className={`pressable min-h-12 rounded-full border px-4 text-[18px] font-semibold ${
                        !customAmount && amount === value
                          ? 'bg-primary text-on-primary border-primary'
                          : 'border-[#868e7b] bg-white text-[#14231a] hover:bg-surface-container'
                      }`}
                    >
                      GHS {value}
                    </button>
                  ))}
                </div>
                <label htmlFor="customAmount" className="block pt-2 text-[15px] font-medium text-[#14231a]">Another amount (GHS)</label>
                <input
                  id="customAmount"
                  inputMode="decimal"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="e.g. 75"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="w-full bg-white border border-outline rounded-xl px-4 py-3.5 focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-all text-on-surface mt-2"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                <div className="space-y-xs">
                  <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="donorName">
                    Your name (you can skip this)
                  </label>
                  <input
                    id="donorName"
                    type="text"
                    placeholder="e.g. Ama Mensah"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    className="w-full bg-white border border-outline rounded-xl px-4 py-3.5 focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-all text-on-surface"
                  />
                </div>
                <div className="space-y-xs">
                  <label className="font-label-lg text-label-lg text-on-surface-variant" htmlFor="donorEmail">
                    Your email
                  </label>
                  <input
                    id="donorEmail"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    className="w-full bg-white border border-outline rounded-xl px-4 py-3.5 focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-all text-on-surface"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={status === 'processing'}
                className={`${primaryButton} w-full !text-[18px]`}
              >
                {status === 'processing' ? (
                  <>
                    <Icon name="progress_activity" className="animate-spin" />
                    Please wait…
                  </>
                ) : (
                  <>
                    Give GHS {selectedAmount ? Number(selectedAmount).toFixed(2) : '0.00'}
                    <Icon name="favorite" filled />
                  </>
                )}
              </button>
              <p className="flex items-center justify-center gap-2 text-[15px] text-on-surface-variant">
                <Icon name="lock" className="text-[20px]" />Paystack takes the payment. We never see your card.
              </p>
            </form>
          </div>
      </div>
    </div>
  )
}
