import SafeImage from '../../components/ui/SafeImage'
import { useEffect, useState } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import { primaryButton } from '../../components/ui/buttonStyles'
import Icon from '../../components/ui/Icon'
import { useAuth } from '../../context/AuthContext'
import { getDashboardMetaForUser } from '../../config/dashboardNav'
import { apiGet } from '../../services/apiClient'
import { submitProfile, toSnakeCasePayload, uploadProfilePicture } from '../../services/profileService'
import YouthProfileForm from '../../components/profile/YouthProfileForm'
import CounselorProfileForm from '../../components/profile/CounselorProfileForm'
import DonorProfileForm from '../../components/profile/DonorProfileForm'

const ROLE_FIELDS = {
  youth: [
    { key: 'fullName', label: 'Name' },
    { key: 'dateOfBirth', label: 'Birthday' },
    { key: 'region', label: 'Region' },
    { key: 'district', label: 'District' },
    { key: 'educationLevel', label: 'School level' },
    { key: 'institution', label: 'School' },
    { key: 'gender', label: 'Gender' },
  ],
  counselor: [
    { key: 'fullName', label: 'Name' },
    { key: 'institution', label: 'School' },
    { key: 'roleTitle', label: 'Your job' },
  ],
  donor: [
    { key: 'fullName', label: 'Name' },
    { key: 'organization', label: 'Organisation' },
    { key: 'donorType', label: 'Who is giving' },
  ],
}

// Stored codes, in words.
const SHOW = {
  primary: 'Primary', jhs: 'JHS', shs: 'SHS', shs_graduate: 'Finished SHS', tertiary: 'University or college',
  male: 'Male', female: 'Female', individual: 'One person', corporate: 'Company', ngo: 'Charity', foundation: 'Foundation',
}

const ROLE_FORM = {
  youth: YouthProfileForm,
  counselor: CounselorProfileForm,
  donor: DonorProfileForm,
}

const PROFILE_ID_KEY = {
  youth: 'youth_profile',
  counselor: 'counselor_profile',
  donor: 'donor_profile',
}

function initialsFor(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function DashboardProfile() {
  const { user, refreshUser } = useAuth()
  const meta = getDashboardMetaForUser(user)
  const fields = ROLE_FIELDS[user?.role] ?? []
  const Form = ROLE_FORM[user?.role]

  const [editing, setEditing] = useState(false)
  const [institutions, setInstitutions] = useState([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    if (user?.role === 'youth' || user?.role === 'counselor') {
      apiGet('/institutions/')
        .then((data) => setInstitutions(data.results ?? data))
        .catch(() => setInstitutions([]))
    }
  }, [user?.role])

  async function handleSave(values) {
    setSaving(true)
    setSaveError('')
    try {
      const profile = user[PROFILE_ID_KEY[user.role]]
      await submitProfile(user.role, profile?.id, toSnakeCasePayload(user.role, values, profile?.full_name))
      await refreshUser()
      setEditing(false)
    } catch {
      setSaveError('Something went wrong while saving your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoError('')
    setUploadingPhoto(true)
    try {
      await uploadProfilePicture(file)
      await refreshUser()
    } catch {
      setPhotoError("Couldn't upload that photo. Please try a different image.")
    } finally {
      setUploadingPhoto(false)
    }
  }

  return (
    <>
      <DashboardPageHeader title="Profile" description="Your details. You can change them any time." />

      <div className="max-w-3xl rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.05)] sm:p-8">
        <div className="mb-7 flex items-center gap-6 pb-7 border-b border-outline-variant/30">
          <div className="relative shrink-0">
            {user?.profile_picture ? (
              <SafeImage
                src={user.profile_picture}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-20 w-20 rounded-lg bg-surface-container-low object-contain"
              />
            ) : (
              <div className="h-20 w-20 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container font-headline-md text-headline-md">
                {initialsFor(user?.fullName)}
              </div>
            )}
            <label
              htmlFor="profile-picture-input"
              title="Change photo"
              className="absolute -bottom-3 -right-3 h-11 w-11 rounded-full border-[3px] border-white bg-primary text-on-primary flex items-center justify-center cursor-pointer shadow"
            >
              <Icon
                name={uploadingPhoto ? 'progress_activity' : 'photo_camera'}
                className={`text-[20px] ${uploadingPhoto ? 'animate-spin' : ''}`}
              />
            </label>
            <input
              id="profile-picture-input"
              aria-label="Change photo"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handlePhotoChange}
              disabled={uploadingPhoto}
            />
          </div>
          <div>
            <p className="font-headline-md text-headline-md text-on-surface">{user?.fullName || 'No name yet'}</p>
            <p className="font-label-md text-label-md text-on-surface-variant">{meta?.label}</p>
            {photoError && <p className="font-label-sm text-caption text-error mt-1">{photoError}</p>}
          </div>
        </div>

        {editing && Form ? (
          <>
            {saveError && (
              <div className="mb-md p-md rounded-lg bg-error-container flex items-start gap-2">
                <Icon name="error" className="text-on-error-container text-[20px]" />
                <p className="font-body-md text-body-md text-on-error-container">{saveError}</p>
              </div>
            )}
            <Form
              onSubmit={handleSave}
              submitting={saving}
              institutions={institutions}
              submitLabel="Save"
              defaultValues={{
                dateOfBirth: user?.dateOfBirth || '',
                region: user?.region || '',
                district: user?.district || '',
                educationLevel: user?.educationLevel || '',
                institution: user?.institutionId || '',
                gender: user?.gender || '',
                roleTitle: user?.roleTitle || '',
                organization: user?.organization || '',
                donorType: user?.donorType || '',
              }}
            />
            <button
              type="button"
              onClick={() => {
                setEditing(false)
                setSaveError('')
              }}
              className="mt-sm inline-flex items-center gap-2 text-on-surface-variant font-label-md text-label-md px-6 py-3 rounded-full hover:bg-surface-container transition-colors"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {fields.map((field) => (
                <div key={field.key}>
                  <dt className="mb-0.5 text-[15px] text-[#4a5142]">
                    {field.label}
                  </dt>
                  <dd className="text-[17px] font-semibold text-[#14231a]">{SHOW[user?.[field.key]] || user?.[field.key] || <span className="font-normal text-[#4a5142]">Not added yet</span>}</dd>
                </div>
              ))}
            </dl>

            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={!Form}
              className={`${primaryButton} mt-8 max-sm:w-full`}
            >
              <Icon name="edit" />
              Change my details
            </button>
          </>
        )}
      </div>
    </>
  )
}
