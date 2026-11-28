import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useAuth } from '../context/AuthContext'
import { getDashboardMetaForUser } from '../config/dashboardNav'
import { ApiError } from '../services/apiClient'
import { requestPasswordReset } from '../services/authService'
import {
  AuthAlert as Alert,
  AuthLogo,
  inputClass,
  PasswordInput,
  primaryButtonClass,
  textLinkClass,
} from '../components/auth/AuthUi'

const HIGHLIGHTS = [
  { icon: 'school', title: 'Scholarship listings', text: 'Explore funding options and check provider requirements' },
  { icon: 'explore', title: 'Career discovery', text: 'Take the quiz and chat with the AI Career Counsellor' },
  { icon: 'group', title: 'Mentorship & growth', text: 'Mentors, a reading tracker and a self-development library' },
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'forgot' | 'sent'
  const [identifier, setIdentifier] = useState(location.state?.email || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [resetIdentifier, setResetIdentifier] = useState('')
  const [resetStatus, setResetStatus] = useState('idle')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage] = useState(location.state?.message || '')

  // Identity comes from the server: `login` exchanges credentials for tokens
  // and reads `/auth/me/`, so the account's own role decides which dashboard
  // to land on. Nothing about the role is ever chosen client-side.
  async function handleSubmit(e) {
    e.preventDefault()
    setErrorMessage('')
    setSubmitting(true)
    try {
      const me = await login(identifier, password)
      navigate(me.profileComplete === false ? '/complete-profile' : getDashboardMetaForUser(me)?.basePath ?? '/')
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // The backend always returns the same generic response whether or not
  // the email matched an account (see PasswordResetRequestView) - that's
  // deliberate, so this always moves to "sent" on success rather than
  // branching on the response. A network/server failure is the only case
  // that stays on the form so the user knows to retry.
  async function handleResetSubmit(e) {
    e.preventDefault()
    setResetStatus('submitting')
    try {
      await requestPasswordReset(resetIdentifier)
      setMode('sent')
    } catch {
      setErrorMessage('Something went wrong sending the reset link. Please try again.')
    } finally {
      setResetStatus('idle')
    }
  }

  function backToLogin() {
    setMode('login')
    setResetStatus('idle')
    setErrorMessage('')
  }

  const headings = {
    login: { title: 'Welcome back', subtitle: 'Continue your journey to growth.' },
    forgot: {
      title: 'Reset password',
      subtitle: "Enter the phone number or email linked to your account and we'll send you a link to reset it.",
    },
    sent: { title: 'Check your inbox', subtitle: "We've sent password reset instructions to your account." },
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f0] text-[#1a2614] md:flex-row">
      {/* Brand panel */}
      <aside className="relative flex flex-col justify-between overflow-hidden border-b border-[#e3e5dc] bg-[#f5f5f0] px-6 py-4 md:w-1/2 md:border-0 md:bg-[#15210f] md:px-14 md:py-14 md:text-white">
        <svg
          viewBox="0 0 400 520"
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          className="pointer-events-none absolute bottom-0 right-0 hidden h-[26%] text-[#22351a] md:block"
          aria-hidden="true"
        >
          <path d="M190 520V150" />
          <path d="M190 260C190 140 120 60 10 55c0 120 70 200 180 205Z" />
          <path d="M190 210c0-110 80-190 210-200" />
          <path d="M190 210c90 0 170-50 210-120" />
        </svg>

        <AuthLogo />

        <div className="relative my-10 hidden max-w-[485px] md:block">
          <h2 className="font-headline-lg text-[44px] font-bold leading-[1.05] tracking-[-0.03em] lg:text-[52px]">
            Nurture your
            <br />
            ambition.
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed text-white/75">
            Join a community built on reliability and organic professional development.
          </p>
          <ul className="mt-9 space-y-2.5">
            {HIGHLIGHTS.map(({ icon, title, text }) => (
              <li key={title} className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2d5a0e]">
                  <Icon name={icon} className="text-[18px] text-white" />
                </span>
                <div>
                  <p className="text-[15px] font-semibold">{title}</p>
                  <p className="text-[13px] text-white/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative hidden text-xs font-medium uppercase tracking-[0.12em] text-[#8fa77a] md:block">
          Where ambition meets direction
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center px-6 py-12 md:px-10">
        <div className="w-full max-w-[405px]">
          <h1 className="font-headline-lg text-[32px] font-bold leading-tight tracking-[-0.02em] md:text-[34px]">
            {headings[mode].title}
          </h1>
          <p className="mt-2 text-[15px] text-[#4a5142]">{headings[mode].subtitle}</p>

          {mode === 'login' && (
            <>
              <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
                {errorMessage && <Alert tone="error" icon="error">{errorMessage}</Alert>}
                {successMessage && <Alert icon="mark_email_read">{successMessage}</Alert>}

                <div className="space-y-2">
                  <label className="block text-sm font-medium" htmlFor="identifier">
                    Email
                  </label>
                  <input
                    id="identifier"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium" htmlFor="password">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage('')
                        setMode('forgot')
                      }}
                      className={`text-sm ${textLinkClass}`}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <PasswordInput
                    id="password"
                    show={showPassword}
                    onToggle={() => setShowPassword((v) => !v)}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <div className="pt-2">
                  <button type="submit" disabled={submitting} className={primaryButtonClass}>
                    {submitting ? (
                      <>
                        <Icon name="progress_activity" className="animate-spin text-[18px]" />
                        Logging in…
                      </>
                    ) : (
                      <>
                        Log in to NextStepGuide <Icon name="arrow_forward" className="text-[18px]" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="mt-7 border-t border-[#e3e5dc] pt-7 text-center text-[15px] text-[#4a5142]">
                Don&apos;t have an account?{' '}
                <Link to="/signup" className={textLinkClass}>
                  Sign up
                </Link>
              </div>
            </>
          )}

          {mode === 'forgot' && (
            <form className="mt-7 space-y-5" onSubmit={handleResetSubmit}>
              {errorMessage && <Alert tone="error" icon="error">{errorMessage}</Alert>}
              <div className="space-y-2">
                <label className="block text-sm font-medium" htmlFor="reset-identifier">
                  Phone number or email
                </label>
                <input
                  id="reset-identifier"
                  type="text"
                  placeholder="Enter your email or phone"
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                  required
                  className={inputClass}
                />
              </div>

              <div className="pt-2">
                <button type="submit" disabled={resetStatus === 'submitting'} className={primaryButtonClass}>
                  {resetStatus === 'submitting' ? (
                    <>
                      <Icon name="progress_activity" className="animate-spin text-[18px]" />
                      Sending link…
                    </>
                  ) : (
                    'Send reset link'
                  )}
                </button>
              </div>

              <div className="border-t border-[#e3e5dc] pt-6 text-center">
                <button type="button" onClick={backToLogin} className={`text-[15px] ${textLinkClass}`}>
                  Back to login
                </button>
              </div>
            </form>
          )}

          {mode === 'sent' && (
            <div className="mt-7 space-y-6">
              <div className="flex items-start gap-3 rounded-xl border border-[#cfe2bd] bg-[#e8f2de] px-4 py-4 text-sm text-[#285000]">
                <Icon name="mark_email_read" className="text-[22px]" />
                <p>
                  If an account exists for <span className="font-semibold">{resetIdentifier}</span>, you&apos;ll receive
                  instructions to reset your password shortly.
                </p>
              </div>
              <div className="border-t border-[#e3e5dc] pt-6 text-center">
                <button type="button" onClick={backToLogin} className={`text-[15px] ${textLinkClass}`}>
                  Back to login
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
