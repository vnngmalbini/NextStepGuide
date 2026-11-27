import Icon from '../ui/Icon'

const TONES = {
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  tertiary: 'bg-tertiary-container text-on-tertiary-container',
  error: 'bg-error-container text-on-error-container',
}

export default function DashboardStatCard({ icon, value, label, tone = 'primary' }) {
  return (
    <div className="relative overflow-hidden bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/40 shadow-sm flex flex-col gap-5">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${TONES[tone] ?? TONES.primary}`}>
        <Icon name={icon} />
      </div>
      <div>
        <p className="text-3xl md:text-4xl font-semibold tracking-tight tabular-nums text-on-surface break-words">{value}</p>
        <p className="mt-2 text-sm font-medium text-on-surface-variant">{label}</p>
      </div>
    </div>
  )
}
