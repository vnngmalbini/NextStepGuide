import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'

export default function QuickActions({ actions = [] }) {
  return (
    <div className="bg-surface-container-lowest p-5 md:p-6 rounded-2xl border border-outline-variant/40 shadow-sm">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-md">Your next steps</h3>
      <p className="-mt-2 mb-5 text-sm text-on-surface-variant">Go straight to the tools and support you need.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {actions.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="group flex items-center gap-3 p-4 rounded-xl border border-outline-variant bg-surface hover:border-secondary hover:bg-secondary-container/30 transition-all"
          >
            <div className="shrink-0 w-10 h-10 rounded-lg bg-primary-fixed flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
              <Icon name={action.icon} />
            </div>
            <span className="font-label-md text-label-md text-on-surface">{action.label}</span>
            <Icon name="arrow_forward" className="ml-auto shrink-0 text-[18px] text-primary" />
          </Link>
        ))}
      </div>
    </div>
  )
}
