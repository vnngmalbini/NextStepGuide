import Icon from '../ui/Icon'

export default function DashboardStatCard({ icon, value, label, tone = 'primary' }) {
  return (
    <div className="flex h-full flex-col gap-4 rounded-3xl border border-outline-variant/50 bg-white p-4 shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:p-6">
      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone === 'error' ? 'bg-error-container text-on-error-container' : 'bg-[#e3f0d6] text-primary'}`}>
        <Icon name={icon} className="text-[26px]" />
      </span>
      <div className="mt-auto">
        <p className="break-words text-[28px] font-bold leading-none tracking-tight text-[#14231a] tabular-nums sm:text-[36px]">{value}</p>
        <p className="mt-2 text-[15px] font-medium leading-snug text-[#4a5142] sm:text-[16px]">{label}</p>
      </div>
    </div>
  )
}
