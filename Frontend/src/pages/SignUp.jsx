import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/auth/AuthShell'
import { AuthAlert, AuthField, PasswordChecks, primaryButtonClass, secondaryLinkClass } from '../components/auth/AuthUi'
import Icon from '../components/ui/Icon'
import { photoSources } from '../components/ui/PhotoHero'
import { SIGN_UP_STEPS } from '../components/auth/signUpSteps'

const ROLES = [
  { key: 'youth', label: 'Young person', photo: 'student-smile', focus: '40% 40%', hint: 'Find a career, a school and money for school.' },
  { key: 'donor', label: 'Sponsor', photo: 'donations', focus: '55% 30%', hint: 'Help students pay for forms and fees.' },
  { key: 'counselor', label: 'Counsellor', photo: 'step-next', focus: '25% 30%', hint: 'Guide the students you look after.' },
]

export default function SignUp() {
  const navigate = useNavigate()
  const location = useLocation()
  // Coming back from step 2 brings the typed details along, so nothing is lost.
  const saved = location.state?.registration
  const [role, setRole] = useState(saved?.role || 'youth')
  const [fullName, setFullName] = useState(saved?.full_name || '')
  const [email, setEmail] = useState(saved?.email || '')
  const [phone, setPhone] = useState(saved?.phone || '')
  const [password, setPassword] = useState(saved?.password || '')
  const [confirmPassword, setConfirmPassword] = useState(saved?.password || '')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [confirmPasswordError, setConfirmPasswordError] = useState('')
  const errorMessage = location.state?.message || ''

  // Nothing is sent to the server here: the details travel to
  // /complete-profile, which creates the account together with the profile.
  function handleSubmit(e) {
    e.preventDefault()
    // Mirrors the backend's AUTH_PASSWORD_VALIDATORS (config/settings.py).
    if (password.length < 8 || /^\d+$/.test(password)) {
      setPasswordError(password.length < 8 ? 'Use 8 letters or numbers, or more.' : 'Add some letters. Only numbers is easy to guess.')
      document.getElementById('password')?.focus()
      return
    }
    if (password !== confirmPassword) {
      setConfirmPasswordError('The two passwords are not the same.')
      document.getElementById('confirm_password')?.focus()
      return
    }
    navigate('/complete-profile', {
      state: { registration: { email, phone: phone || undefined, password, role, full_name: fullName } },
    })
  }

  return (
    <AuthShell photo="library-study" focus="45% 0%" caption="Join us. It is free." title="Create your account" step={1} steps={SIGN_UP_STEPS}>
      <form className="space-y-5" onSubmit={handleSubmit}>
        {errorMessage && <AuthAlert tone="error" icon="error">{errorMessage}</AuthAlert>}

        <fieldset>
          <legend className="mb-2 text-[16px] font-semibold">Who are you?</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {ROLES.map((r) => (
              <label key={r.key} className="group relative block cursor-pointer">
                <input type="radio" name="role" value={r.key} checked={role === r.key} onChange={() => setRole(r.key)} aria-describedby="role-hint" className="peer sr-only" />
                <span className="block h-full overflow-hidden rounded-2xl border-2 border-[#dfe3d6] bg-white transition-colors group-hover:border-primary/50 peer-checked:border-primary peer-checked:bg-[#e8f2de] peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2">
                  <img {...photoSources(r.photo)} sizes="150px" alt="" decoding="async" style={{ objectPosition: r.focus }} className="aspect-[4/3] w-full max-w-none object-cover" />
                  <span className="flex min-h-[48px] items-center justify-center px-1 py-1.5 text-center text-[15px] font-semibold leading-tight">{r.label}</span>
                </span>
                <span aria-hidden="true" className="absolute right-1.5 top-1.5 hidden h-6 w-6 items-center justify-center rounded-full bg-primary text-white shadow peer-checked:flex">
                  <Icon name="check" className="text-[16px]" />
                </span>
              </label>
            ))}
          </div>
          <p id="role-hint" aria-live="polite" className="mt-2 text-[15px] text-[#4a5142]">{ROLES.find((r) => r.key === role)?.hint}</p>
        </fieldset>

        <AuthField id="full_name" label="Full name" type="text" autoComplete="name" placeholder="Ama Mensah" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <AuthField id="email" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <AuthField id="phone" label="Phone number" optional type="tel" autoComplete="tel" placeholder="024 000 0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <AuthField
          id="password"
          label="Make a password"
          type="password"
          show={showPassword}
          onToggle={() => setShowPassword((v) => !v)}
          autoComplete="new-password"
          describedBy="password-rules"
          error={passwordError}
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setPasswordError('')
          }}
        />
        <AuthField
          id="confirm_password"
          label="Type it again"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          describedBy="password-rules"
          error={confirmPasswordError}
          required
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value)
            setConfirmPasswordError('')
          }}
        />
        <PasswordChecks id="password-rules" password={password} confirm={confirmPassword} />

        <button type="submit" className={primaryButtonClass}>Continue <Icon name="arrow_forward" className="text-[20px]" /></button>
      </form>

      <div className="mt-7 border-t border-[#e3e5dc] pt-6">
        <p className="mb-3 text-center text-[16px] text-[#4a5142]">Already have an account?</p>
        <Link to="/login" className={secondaryLinkClass}>Log in</Link>
      </div>
    </AuthShell>
  )
}
