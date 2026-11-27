import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'

export default function OverviewFeature({ eyebrow, title, description, icon, to, action, children }) {
  return (
    <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-outline-variant/40 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-outline-variant/30 px-6 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-container text-primary"><Icon name={icon} className="text-[20px]" /></span>
        <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">{eyebrow}</p>
      </div>
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <h3 className="text-xl font-semibold leading-snug tracking-tight text-on-surface">{title}</h3>
        <p className="mt-3 text-sm leading-7 text-on-surface-variant">{description}</p>
        {children}
        <div className="mt-auto pt-6">
          <Link to={to} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-on-primary-container">{action}<Icon name="arrow_forward" className="text-[18px]" /></Link>
        </div>
      </div>
    </section>
  )
}
