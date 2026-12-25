import AuthShell from '../components/auth/AuthShell'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getDashboardMetaForUser } from '../config/dashboardNav'
import { ApiError } from '../services/apiClient'
import { requestPasswordReset } from '../services/authService'
import { AuthAlert, AuthField, primaryButtonClass, secondaryLinkClass, SubmitLabel, textLinkClass } from '../components/auth/AuthUi'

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
    setErrorMessage('')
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
    login: { title: 'Welcome back', subtitle: 'Log in to continue.' },
    forgot: { title: 'Forgot your password?', subtitle: 'Type your email or phone number. We will send you a link to make a new one.' },
    sent: { title: 'Check your messages' },
  }

  return (
    <AuthShell
      photo="students-uniform"
      focus="60% 30%"
      caption="Your next step starts here."
      title={headings[mode].title}
      subtitle={headings[mode].subtitle}
      onBack={mode === 'login' ? undefined : backToLogin}
    >
      {mode === 'login' && (
        <>
          <form className="space-y-5" onSubmit={handleSubmit}>
            {errorMessage && <AuthAlert tone="error" icon="error">{errorMessage}</AuthAlert>}
            {successMessage && <AuthAlert icon="check_circle">{successMessage}</AuthAlert>}
            <AuthField id="identifier" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
            <AuthField
              id="password"
              label="Password"
              type="password"
              show={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" disabled={submitting} className={primaryButtonClass}>
              <SubmitLabel busy={submitting} busyLabel="Logging in…">Log in</SubmitLabel>
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMessage('')
                setResetIdentifier(identifier)
                setMode('forgot')
              }}
              className={`mx-auto flex min-h-11 items-center px-3 text-[16px] ${textLinkClass}`}
            >
              Forgot password?
            </button>
          </form>
          <div className="mt-4 border-t border-[#e3e5dc] pt-6">
            <p className="mb-3 text-center text-[16px] text-[#4a5142]">New here? It is free.</p>
            <Link to="/signup" className={secondaryLinkClass}>Create an account</Link>
          </div>
        </>
      )}

      {mode === 'forgot' && (
        <form className="space-y-5" onSubmit={handleResetSubmit}>
          {errorMessage && <AuthAlert tone="error" icon="error">{errorMessage}</AuthAlert>}
          <AuthField id="reset-identifier" label="Email or phone number" type="text" autoComplete="username" placeholder="you@example.com" value={resetIdentifier} onChange={(e) => setResetIdentifier(e.target.value)} required />
          <button type="submit" disabled={resetStatus === 'submitting'} className={primaryButtonClass}>
            <SubmitLabel busy={resetStatus === 'submitting'} busyLabel="Sending…">Send me a link</SubmitLabel>
          </button>
        </form>
      )}

      {mode === 'sent' && (
        <div className="space-y-5">
          <AuthAlert icon="mark_email_read">
            If <span className="font-semibold">{resetIdentifier}</span> has an account, a link is on its way. It can take a few minutes. Check your spam folder too.
          </AuthAlert>
          <button type="button" onClick={backToLogin} className={primaryButtonClass}>Back to log in</button>
        </div>
      )}
    </AuthShell>
  )
}
