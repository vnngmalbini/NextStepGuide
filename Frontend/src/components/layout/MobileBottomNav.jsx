import { Link, useLocation } from 'react-router-dom'
import Icon from '../ui/Icon'
import { MOBILE_BOTTOM_NAV, pathIsActive } from '../../config/publicNav'

export default function MobileBottomNav() {
  const location = useLocation()

  return (
    <nav
      aria-label="Primary"
      className="md:hidden fixed bottom-0 left-0 z-50 flex w-full items-center justify-around gap-1 rounded-t-2xl border-t border-outline-variant/30 bg-surface-container-lowest/95 px-3 pt-2.5 pb-safe shadow-[0_-8px_24px_rgba(43,22,17,0.08)] backdrop-blur-md"
    >
      {MOBILE_BOTTOM_NAV.map((item) => {
        const active = pathIsActive(location.pathname, item.to, item.prefixes)
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={
              active
                ? 'flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl bg-primary-container px-2 py-1.5 text-on-primary-container transition-transform duration-150 active:scale-90'
                : 'flex min-w-0 flex-1 flex-col items-center justify-center py-1.5 text-on-surface-variant transition-all hover:text-primary'
            }
          >
            <Icon name={item.icon} filled={active} />
            <span className="font-label-sm text-label-sm">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
