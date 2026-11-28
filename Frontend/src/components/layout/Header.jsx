import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Icon from '../ui/Icon'
import BrandLogo from '../ui/BrandLogo'
import NavDrawer from './NavDrawer'
import { useAuth } from '../../context/AuthContext'
import { getDashboardMetaForUser } from '../../config/dashboardNav'
import { PUBLIC_NAV, pathIsActive } from '../../config/publicNav'

const linkClass = (active) =>
  `pressable rounded-lg px-2 py-2 text-[14px] xl:px-3 xl:text-[15px] ${
    active
      ? 'bg-[#eef2e9] font-semibold text-[#14231a]'
      : 'font-medium text-on-surface-variant hover:bg-[#f1f4ee] hover:text-[#14231a]'
  }`

const outlineBtn =
  'inline-flex items-center justify-center rounded-xl border border-outline-variant bg-white font-label-md text-label-md text-[#14231a] pressable hover:bg-[#f1f4ee]'
const primaryBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-label-md text-label-md text-on-primary shadow-sm pressable hover:shadow-md whitespace-nowrap'

function NavDropdown({ link, active }) {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)
  const closeTimer = useRef(null)

  function scheduleClose() {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpen(false), 120)
  }

  function cancelClose() {
    clearTimeout(closeTimer.current)
    setOpen(true)
  }

  function handleTriggerClick(e) {
    if (!open) {
      e.preventDefault()
      setOpen(true)
    }
  }

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => e.key === 'Escape' && setOpen(false)
    const onPointerDown = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={cancelClose}
      onMouseLeave={scheduleClose}
      onFocus={cancelClose}
      onBlur={(e) => {
        if (!wrapperRef.current?.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <Link
        to={link.to}
        onClick={handleTriggerClick}
        aria-expanded={open}
        aria-haspopup="true"
        aria-current={active ? 'page' : undefined}
        className={`${linkClass(active)} flex items-center gap-0.5 whitespace-nowrap`}
      >
        {link.label}
        <Icon
          name="expand_more"
          className={`text-[16px] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </Link>
      <div
        className={`absolute left-1/2 top-full w-72 -translate-x-1/2 origin-top pt-3 transition-[opacity,transform,visibility] ${
          open
            ? 'visible translate-y-0 scale-100 opacity-100 duration-300 ease-spring'
            : 'invisible -translate-y-1 scale-95 opacity-0 duration-150 ease-emphasized'
        }`}
      >
        <div className="flex flex-col gap-0.5 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-2 shadow-2xl dark:bg-surface-container">
          {link.children.map((child) => {
            const childActive = pathIsActive(location.pathname, child.to)
            return (
              <Link
                key={child.to}
                to={child.to}
                tabIndex={open ? 0 : -1}
                aria-current={childActive ? 'page' : undefined}
                className={`pressable flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 font-label-md text-label-md ${
                  childActive
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface hover:bg-surface-container hover:text-primary'
                }`}
              >
                <Icon name={child.icon} className="text-[20px] text-primary" />
                {child.label}
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function Header() {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const { isLoggedIn, user } = useAuth()
  const dashboard = isLoggedIn && user?.profileComplete !== false ? getDashboardMetaForUser(user) : null

  const isActive = (link) => pathIsActive(location.pathname, link.to, link.prefixes)

  return (
    <>
      <header className="fixed top-0 left-0 z-50 h-16 w-full border-b border-outline-variant/30 bg-white/90 pt-safe backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-margin-mobile md:px-margin-desktop">
          <div className="flex min-w-0 items-center gap-2">
            <Link to="/" className="flex min-w-0 items-center" aria-label="NextStepGuide home">
              <BrandLogo />
            </Link>
          </div>
          <nav className="ml-4 mr-auto hidden items-center gap-0.5 lg:flex xl:ml-10 xl:gap-1" aria-label="Main">
            {PUBLIC_NAV.map((link) =>
              link.children ? (
                <NavDropdown key={link.label} link={link} active={isActive(link)} />
              ) : (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={isActive(link) ? 'page' : undefined}
                  className={linkClass(isActive(link))}
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/search" aria-label="Search" className={`${outlineBtn} h-10 w-10`}>
              <Icon name="search" className="text-[20px]" />
            </Link>
            <Link to="/donate" className={`${outlineBtn} hidden h-10 px-4 sm:inline-flex lg:hidden xl:inline-flex`}>
              Donate
            </Link>
            {dashboard ? (
              <Link to={dashboard.basePath} className={primaryBtn}>
                My Journey
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden whitespace-nowrap px-2 font-label-md text-label-md text-on-surface-variant pressable hover:text-[#14231a] lg:inline-block"
                >
                  Log in
                </Link>
                <Link to="/signup" className={`mobile-signup ${primaryBtn}`}>
                  Sign up
                </Link>
              </>
            )}
            {/* Sits beside search on phones and tablets so both controls are
                within thumb reach on the same side; the drawer opens from the
                right to match. Hidden from lg, where the full nav shows. */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className={`${outlineBtn} h-10 w-10 lg:hidden`}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
            >
              <Icon name="menu" className="text-[22px]" />
            </button>
          </div>
        </div>
      </header>
      <NavDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  )
}
