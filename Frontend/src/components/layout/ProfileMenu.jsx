import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import Avatar from '../ui/Avatar'

const PANEL_WIDTH = 224
const VIEWPORT_MARGIN = 8

/**
 * Account menu, collapsed into a single dropdown trigger: Profile and
 * Settings used to be permanent items in the main nav list, and Log Out a
 * separate icon button next to the name - three things fighting for space
 * that only ever apply to "my account". Panel is portaled and positioned
 * from the trigger's live bounding rect so it can't be clipped the way the
 * old notification dropdown was.
 */
export default function ProfileMenu({
  displayName,
  roleLabel,
  profilePicture,
  profilePath,
  settingsPath,
  onLogout,
}) {
  const [open, setOpen] = useState(false)
  const [panelPos, setPanelPos] = useState(null)
  const buttonRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (buttonRef.current?.contains(e.target)) return
      if (panelRef.current?.contains(e.target)) return
      setOpen(false)
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  useEffect(() => {
    if (!open) return

    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect()
      if (!rect) return
      const left = Math.min(Math.max(rect.right - PANEL_WIDTH, VIEWPORT_MARGIN), window.innerWidth - PANEL_WIDTH - VIEWPORT_MARGIN)
      setPanelPos({ top: rect.bottom + 8, left })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open])

  const close = () => setOpen(false)

  const handleLogoutClick = () => {
    close()
    onLogout()
  }

  const rowClass = 'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[16px] font-medium'

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-left transition-colors hover:bg-[#eef3e6]"
      >
        <Avatar name={displayName} src={profilePicture} size="sm" />
        <span className="min-w-0 max-w-[180px]">
          <span className="block truncate text-[16px] font-semibold leading-tight text-[#14231a]">{displayName}</span>
          <span className="block text-[14px] leading-tight text-[#4a5142]">{roleLabel}</span>
        </span>
        <Icon name="expand_more" className={`text-[22px] text-[#4a5142] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && panelPos && createPortal(
        <div ref={panelRef} style={{ position: 'fixed', top: panelPos.top, left: panelPos.left, width: PANEL_WIDTH }} className="z-50 animate-scale-in rounded-[22px] border border-[#e3e5dc] bg-white p-2 shadow-2xl">
          {profilePath && <Link to={profilePath} onClick={close} className={`${rowClass} text-[#14231a] hover:bg-[#f2f5ec]`}><Icon name="person" className="text-[22px] text-primary" /> Profile</Link>}
          <Link to={settingsPath} onClick={close} className={`${rowClass} text-[#14231a] hover:bg-[#f2f5ec]`}><Icon name="settings" className="text-[22px] text-primary" /> Settings</Link>
          <button type="button" onClick={handleLogoutClick} className={`${rowClass} text-error hover:bg-[#fdecea]`}><Icon name="logout" className="text-[22px]" /> Log out</button>
        </div>,
        document.body,
      )}
    </>
  )
}
