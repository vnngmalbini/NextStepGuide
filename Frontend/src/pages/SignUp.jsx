import SafeImage from '../components/ui/SafeImage'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import {
  AuthAlert,
  AuthLogo,
  inputClass,
  PasswordInput,
  primaryButtonClass,
  textLinkClass,
} from '../components/auth/AuthUi'
import { imagekitUrl } from '../utils/imagekit'

const ROLES = [
  { key: 'youth', label: 'Young person', icon: 'person', hint: 'Find scholarships, careers and mentors.' },
  { key: 'donor', label: 'Sponsor', icon: 'volunteer_activism', hint: 'Fund application forms and support students.' },
  { key: 'counselor', label: 'Counselor', icon: 'chat', hint: 'Guide and track your assigned students.' },
]

// Mirrors the backend's AUTH_PASSWORD_VALIDATORS (config/settings.py).
const PASSWORD_RULES = 'At least 8 characters, not all numbers, and not a common password or close to your name.'

export default function SignUp() {
  const navigate = useNavigate()
  const location = useLocation()
  const [role, setRole] = useState('youth')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [confirmPasswordError, setConfirmPasswordError] = useState('')
  const [errorMessage, setErrorMessage] = useState(location.state?.message || '')

  // Nothing is sent to the server here: the details travel to
  // /complete-profile, which creates the account together with the profile.
  function handleSubmit(e) {
    e.preventDefault()

    if (password.length < 8) {
      setErrorMessage('Please choose a password with at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match.')
      return
    }
    setConfirmPasswordError('')
    setErrorMessage('')

    if (!role) {
      setErrorMessage('Please select who you are.')
      return
    }

    navigate('/complete-profile', {
      state: {
        registration: {
          email,
          phone: phone || undefined,
          password,
          role,
          full_name: fullName,
        },
      },
    })
  }

  const selectedRole = ROLES.find((r) => r.key === role)

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f0] text-[#1a2614] md:flex-row">
      {/* Brand panel */}
      <aside className="relative overflow-hidden border-b border-[#e3e5dc] bg-[#f5f5f0] px-6 py-4 md:w-1/2 md:border-0 md:bg-[#15210f] md:px-10 md:py-10 md:text-white">
        <svg
          viewBox="0 0 400 520"
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          className="pointer-events-none absolute bottom-0 right-0 hidden h-[34%] text-[#22351a] md:block"
          aria-hidden="true"
        >
          <path d="M190 520V150" />
          <path d="M190 260C190 140 120 60 10 55c0 120 70 200 180 205Z" />
          <path d="M190 210c0-110 80-190 210-200" />
          <path d="M190 210c90 0 170-50 210-120" />
        </svg>

        <AuthLogo />

        <div className="relative mt-7 hidden max-w-[460px] md:block">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/85">
            <Icon name="verified_user" className="text-[15px]" />
            Secure registration
          </span>
          <h2 className="mt-5 font-headline-lg text-[40px] font-bold leading-[1.05] tracking-[-0.03em] lg:text-[48px]">
            Where ambition meets direction.
          </h2>
          <p className="mt-5 text-[16px] leading-relaxed text-white/75">
            Create your account to get started and unlock a world of professional growth and organic connections.
          </p>
          <SafeImage
            className="mt-8 aspect-[4/3] w-full rounded-2xl object-contain shadow-[0_24px_48px_rgba(0,0,0,0.35)]"
            alt="A group of smiling young people sitting together outdoors."
            loading="lazy"
            decoding="async"
            src={imagekitUrl('site/signup-1584365098838-50ccef838f4a.jpg', 'w-1000,q-80')}
          />
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center px-6 py-12 md:px-10">
        <div className="w-full max-w-[400px]">
          <h1 className="font-headline-lg text-[30px] font-bold leading-tight tracking-[-0.02em] md:text-[32px]">
            Join the community
          </h1>
          <p className="mt-1.5 text-[15px] text-[#4a5142]">Step 1 of 2: your account. Next, a few profile details.</p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {errorMessage && (
              <AuthAlert tone="error" icon="error">
                {errorMessage}
              </AuthAlert>
            )}

            <fieldset>
              <legend className="mb-2 text-sm font-medium">I am a…</legend>
              <div className="grid grid-cols-3 gap-2.5">
                {ROLES.map((r) => {
                  const selected = role === r.key
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => setRole(r.key)}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-4 text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-[#2d5a0e] bg-[#e8f2de] ring-1 ring-[#2d5a0e]'
                          : 'border-[#d5d9cc] bg-white hover:border-[#2d5a0e]/50'
                      }`}
                    >
                      <Icon name={r.icon} className="text-[20px] text-[#1a2614]" />
                      {r.label}
                    </button>
                  )
                })}
              </div>
              {selectedRole && <p className="mt-2 text-xs text-[#5b6252]">{selectedRole.hint}</p>}
            </fieldset>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium" htmlFor="full_name">
                Full name
              </label>
              <input
                id="full_name"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium" htmlFor="phone">
                  Phone number
                </label>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+233 24 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium" htmlFor="password">
                Create password
              </label>
              <PasswordInput
                id="password"
                show={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                required
                aria-describedby="password-rules"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p id="password-rules" className="text-xs text-[#5b6252]">
                {PASSWORD_RULES}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium" htmlFor="confirm_password">
                Confirm password
              </label>
              <input
                id="confirm_password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                required
                aria-invalid={!!confirmPasswordError}
                aria-describedby={confirmPasswordError ? 'confirm-password-error' : undefined}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (confirmPasswordError) setConfirmPasswordError('')
                }}
                className={`${inputClass} ${confirmPasswordError ? '!border-error focus:!ring-error/20' : ''}`}
              />
              {confirmPasswordError && <p id="confirm-password-error" role="alert" className="text-xs font-medium text-error">{confirmPasswordError}</p>}
            </div>

            <div className="pt-2">
              <button type="submit" className={primaryButtonClass}>
                Continue <Icon name="arrow_forward" className="text-[18px]" />
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-[#e3e5dc] pt-6 text-center text-[15px] text-[#4a5142]">
            Already have an account?{' '}
            <Link to="/login" className={textLinkClass}>
              Log in
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
