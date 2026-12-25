import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'

// The menu is rebuilt when moving between dashboard and shared pages, so the
// scroll position is kept here to stop it jumping back to the top.
let savedScroll = 0

const rowClass = 'group flex min-h-12 items-center gap-3 rounded-2xl px-3 text-[16px] transition-colors duration-200'

/** Grouped links for a role's dashboard. Used by the laptop sidebar and the phone drawer. */
export default function DashboardMenu({ groups, activeTo, onNavigate, rememberScroll = false, className = '' }) {
  const navRef = useRef(null)

  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return
    if (rememberScroll) nav.scrollTop = savedScroll
    const current = nav.querySelector('[aria-current="page"]')
    if (!current) return
    const top = current.offsetTop - nav.offsetTop
    if (top < nav.scrollTop || top + current.offsetHeight > nav.scrollTop + nav.clientHeight) {
      nav.scrollTop = top - nav.clientHeight / 2
    }
  }, [activeTo, rememberScroll])

  return (
    <nav ref={navRef} aria-label="Dashboard" onScroll={rememberScroll ? (e) => { savedScroll = e.currentTarget.scrollTop } : undefined} className={`overflow-y-auto overscroll-contain ${className}`}>
      {groups.map((group) => (
        <div key={group.label || 'home'} role="group" aria-label={group.label || undefined} className="mb-5 last:mb-2">
          {group.label && <p className="mb-1.5 px-3 text-[14px] font-semibold text-[#5b6252]">{group.label}</p>}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = item.to === activeTo
              return (
                <li key={item.to}>
                  <Link to={item.to} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={`${rowClass} ${active ? 'bg-[#e3f0d6] font-bold text-[#234708]' : 'font-medium text-[#2f3b30] hover:bg-[#f2f5ec]'}`}>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${active ? 'bg-primary text-white' : 'bg-[#f0f3ea] text-primary group-hover:bg-white'}`}>
                      <Icon name={item.icon} filled={active} className="text-[20px]" />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}
