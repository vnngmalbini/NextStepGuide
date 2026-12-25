import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../services/apiClient'
import { confirmPasswordReset } from '../services/authService'
import AuthShell from '../components/auth/AuthShell'
import { AuthAlert, AuthField, PasswordChecks, primaryButtonClass, SubmitLabel } from '../components/auth/AuthUi'

export default function ResetPasswordConfirm() {
  const { uid, token } = useParams()
  const navigate = useNavigate()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorMessage('')

    if (newPassword !== confirmPassword) {
      setErrorMessage('The two passwords are not the same.')
      return
    }

    setSubmitting(true)
    try {
      await confirmPasswordReset({ uid, token, newPassword })
      navigate('/login', { state: { message: 'Your new password is saved. Please log in.' } })
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell photo="library-study" caption="Back on track." title="Make a new password" onBack={() => navigate('/login')}>
      <form className="space-y-5" onSubmit={handleSubmit}>
        {errorMessage && <AuthAlert tone="error" icon="error">{errorMessage}</AuthAlert>}
        <AuthField id="new-password" label="New password" type="password" show={showPassword} onToggle={() => setShowPassword((v) => !v)} autoComplete="new-password" describedBy="reset-rules" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        <AuthField id="confirm-password" label="Type it again" type={showPassword ? 'text' : 'password'} autoComplete="new-password" describedBy="reset-rules" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        <PasswordChecks id="reset-rules" password={newPassword} confirm={confirmPassword} />
        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          <SubmitLabel busy={submitting} busyLabel="Saving…">Save new password</SubmitLabel>
        </button>
      </form>
    </AuthShell>
  )
}
