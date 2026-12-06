import Icon from '../ui/Icon'

// How a programme's admission data stands against official sources. Records
// nobody has reviewed yet show nothing, so the badge only appears when it
// tells the reader something.
const STATUSES = {
  verified: {
    icon: 'verified',
    label: 'Verified',
    className: 'border-primary/25 bg-[#eef5e6] text-primary',
  },
  unverified: {
    icon: 'help',
    label: 'Not yet verified',
    className: 'border-[#ecd9ad] bg-[#fbf1dc] text-[#7a4f00]',
  },
  conflicting: {
    icon: 'report',
    label: 'Conflicts with official source',
    className: 'border-error/30 bg-error-container text-on-error-container',
  },
}

export default function VerificationBadge({ course, className = '' }) {
  const status = STATUSES[course?.verification_status]
  if (!status) return null
  const year = course.verification_status === 'verified' ? course.cutoff_point_year : ''
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${status.className} ${className}`}
      title={course.verification_notes || undefined}
    >
      <Icon name={status.icon} filled className="text-[14px]" aria-hidden="true" />
      {status.label}
      {year && <span className="font-normal opacity-80">· {year}</span>}
    </span>
  )
}
