import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import Avatar from '../ui/Avatar'
import DashboardMenu from './DashboardMenu'

/** Phone and tablet menu: slides in from the side its button is on. */
export default function DashboardDrawer({ open, onClose, groups, account, activeTo, displayName, roleLabel, picture, onLogout }) {
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    panelRef.current?.querySelector('button')?.focus({ preventScroll: true })
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const stops = panelRef.current.querySelectorAll('a[href], button')
      const [first, last] = [stops[0], stops[stops.length - 1]]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      opener?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  // Close if the window grows into the laptop layout, which has its own menu.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)')
    const onChange = () => wide.matches && onClose()
    wide.addEventListener('change', onChange)
    return () => wide.removeEventListener('change', onChange)
  }, [onClose])

  return createPortal(
    <div inert={!open} className={`fixed inset-0 z-[75] lg:hidden ${open ? '' : 'pointer-events-none'}`}>
      <div onClick={onClose} className={`absolute inset-0 bg-[#0f1b0c]/45 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`absolute inset-y-0 right-0 flex w-[min(88vw,360px)] flex-col rounded-l-[30px] bg-white shadow-2xl motion-reduce:transition-none ${open ? 'visible translate-x-0 transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]' : 'invisible translate-x-full transition-[transform,visibility] duration-[240ms] ease-in'}`}
      >
        <div className="flex items-center gap-3 border-b border-[#e3e5dc] py-4 pl-5 pr-3">
          <Avatar name={displayName} src={picture} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold text-[#14231a]">{displayName}</p>
            <p className="text-[15px] text-[#4a5142]">{roleLabel}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-12 w-12 items-center justify-center rounded-full text-[#14231a] hover:bg-[#f2f5ec]">
            <Icon name="close" className="text-[26px]" />
          </button>
        </div>
        <DashboardMenu groups={groups} activeTo={activeTo} onNavigate={onClose} className="flex-1 px-3 py-4" />
        <div className="grid auto-cols-fr grid-flow-col gap-2 border-t border-[#e3e5dc] p-3">
          {account.map((item) => (
            <Link key={item.to} to={item.to} onClick={onClose} aria-current={item.to === activeTo ? 'page' : undefined} className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-[15px] font-semibold ${item.to === activeTo ? 'bg-[#e3f0d6] text-[#234708]' : 'text-[#14231a] hover:bg-[#f2f5ec]'}`}>
              <Icon name={item.icon} className="text-[22px] text-primary" /> {item.label}
            </Link>
          ))}
          <button type="button" onClick={onLogout} className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-[15px] font-semibold text-error hover:bg-[#fdecea]">
            <Icon name="logout" className="text-[22px]" /> Log out
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
