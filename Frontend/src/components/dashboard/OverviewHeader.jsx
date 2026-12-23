import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'

export default function OverviewHeader({ eyebrow, title, description, to, action, icon = 'arrow_forward' }) {
  return (
    <header className="overview-header mb-8">
      <div className="relative z-10 max-w-xl md:max-w-[50%]">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
        <h1 className="text-3xl font-bold tracking-tight text-on-surface md:text-4xl">{title}</h1>
        <p className="mt-3 max-w-xl text-sm leading-7 text-on-surface-variant md:text-base">{description}</p>
        {to && <Link to={to} className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2b5400]">{action}<Icon name={icon} className="text-[18px]" /></Link>}
      </div>
      <div className="glass relative z-10 mt-5 flex w-fit items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-on-surface md:mt-0 md:self-start">
        <Icon name="calendar_today" className="text-[16px]" />
        {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
      </div>
    </header>
  )
}
