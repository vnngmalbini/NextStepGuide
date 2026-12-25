import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/auth/AuthShell'
import { AuthAlert } from '../components/auth/AuthUi'
import { SIGN_UP_STEPS } from '../components/auth/signUpSteps'
import { useAuth } from '../context/AuthContext'
import { getDashboardMetaForUser } from '../config/dashboardNav'
import { submitProfile, toSnakeCasePayload } from '../services/profileService'
import { apiGet } from '../services/apiClient'
import YouthProfileForm from '../components/profile/YouthProfileForm'
import CounselorProfileForm from '../components/profile/CounselorProfileForm'
import DonorProfileForm from '../components/profile/DonorProfileForm'

const ROLE_META = {
  youth: { Form: YouthProfileForm, photo: 'students-uniform', focus: '60% 30%', subtitle: 'This helps us show the right schools for you.' },
  counselor: { Form: CounselorProfileForm, photo: 'step-next', focus: '25% 35%', subtitle: 'Tell us where you work.' },
  donor: { Form: DonorProfileForm, photo: 'donations', focus: '55% 35%', subtitle: 'Tell us who is giving.' },
}

const GENERIC_ERROR = 'Something went wrong while saving your profile. Please try again.'

function humanizeField(key) {
  const words = key.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// The register and profile endpoints use DRF's default error format:
// serializer validation gives { field: ["message", ...] }, while auth,
// permission, not-found and throttle errors give { detail: "message" }.
function getErrorMessages(error) {
  const data = error?.data
  if (!data || typeof data !== 'object') return [GENERIC_ERROR]
  if (typeof data.detail === 'string') return [data.detail]
  const messages = Object.entries(data).flatMap(([field, fieldErrors]) =>
    [].concat(fieldErrors).map((message) => `${humanizeField(field)}: ${message}`),
  )
  return messages.length > 0 ? messages : [GENERIC_ERROR]
}

const PROFILE_ID_KEY = {
  youth: 'youth_profile',
  counselor: 'counselor_profile',
  donor: 'donor_profile',
}

export default function CompleteProfile() {
  const { user, isLoggedIn, register, login, refreshUser, loading: authLoading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [status, setStatus] = useState('idle') // idle | submitting | error
  const [errorMessages, setErrorMessages] = useState([])
  const [institutions, setInstitutions] = useState([])
  const registration = location.state?.registration
  const isRegistrationFlow = Boolean(registration)
  // During sign-up nobody is logged in yet, so the role comes from the
  // registration details; afterwards it comes from the account itself.
  const role = isRegistrationFlow ? registration.role : user?.role

  useEffect(() => {
    if (role === 'youth' || role === 'counselor') {
      apiGet('/institutions/')
        .then((data) => setInstitutions(data.results ?? data))
        .catch(() => setInstitutions([]))
    }
  }, [role])

  if (authLoading && !isRegistrationFlow) return null
  // Sign-up details only live in this navigation's state, so a direct visit
  // has none. Send people back to the start of sign-up (not to log in, since
  // their account doesn't exist yet) with an explanation.
  if (!isLoggedIn && !isRegistrationFlow) {
    return (
      <Navigate
        to="/signup"
        replace
        state={{ message: 'Your sign-up was interrupted before your account was created. Please enter your details again.' }}
      />
    )
  }
  if (user?.profileComplete) return <Navigate to={getDashboardMetaForUser(user)?.basePath ?? '/'} replace />

  const meta = ROLE_META[role] ?? ROLE_META.youth
  const { Form, photo, focus, subtitle } = meta

  async function handleSubmit(values) {
    setStatus('submitting')
    setErrorMessages([])
    try {
      if (isRegistrationFlow) {
        await register({ ...registration, ...toSnakeCasePayload(registration.role, values, registration.full_name) })
        // The account is active straight away, so sign the person in rather
        // than making them type the password they just chose a second time.
        try {
          const me = await login(registration.email, registration.password)
          navigate(getDashboardMetaForUser(me)?.basePath ?? '/', { replace: true })
        } catch {
          navigate('/login', {
            replace: true,
            state: {
              email: registration.email,
              message: 'Your account was created. Please log in to continue.',
            },
          })
        }
        return
      }
      const profile = user[PROFILE_ID_KEY[user.role]]
      await submitProfile(user.role, profile?.id, toSnakeCasePayload(user.role, values, profile?.full_name))
      const updatedUser = await refreshUser()
      navigate(getDashboardMetaForUser(updatedUser)?.basePath ?? '/', { replace: true })
    } catch (error) {
      setStatus('error')
      setErrorMessages(getErrorMessages(error))
    }
  }

  return (
    <AuthShell
      wide
      photo={photo}
      focus={focus}
      caption="Almost there."
      title="A few more details"
      subtitle={subtitle}
      step={isRegistrationFlow ? 2 : undefined}
      steps={isRegistrationFlow ? SIGN_UP_STEPS : undefined}
      onBack={isRegistrationFlow ? () => navigate('/signup', { state: { registration } }) : undefined}
    >
      {status === 'error' && (
        <div className="mb-5">
          <AuthAlert tone="error" icon="error">
            {errorMessages.map((message) => <p key={message}>{message}</p>)}
          </AuthAlert>
        </div>
      )}
      <Form
        onSubmit={handleSubmit}
        submitting={status === 'submitting'}
        institutions={institutions}
        submitLabel={isRegistrationFlow ? 'Create my account' : 'Save and continue'}
        deferInstitutionCreation={isRegistrationFlow}
      />
    </AuthShell>
  )
}
