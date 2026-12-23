import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../ui/Icon'
import BrandLogo from '../ui/BrandLogo'
import { useAuth } from '../../context/AuthContext'
import { getDashboardMetaForUser } from '../../config/dashboardNav'
import { PUBLIC_NAV, pathIsActive } from '../../config/publicNav'

export default function NavDrawer({ open, onClose }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { isLoggedIn, user, logout } = useAuth()

  const dashboard = isLoggedIn && user?.profileComplete !== false ? getDashboardMetaForUser(user) : null

  const sections = [
    ...(dashboard
      ? [
          {
            label: 'My Journey',
            children: [
              { label: 'Dashboard', to: dashboard.basePath, icon: 'dashboard' },
              { label: 'Find my career', to: '/career-quiz', icon: 'psychology' },
              { label: 'Free lessons', to: '/learning', icon: 'menu_book' },
              { label: 'Internships and more', to: '/opportunities', icon: 'explore' },
            ],
          },
        ]
      : []),
    ...PUBLIC_NAV,
  ]

  function handleLogout() {
    logout()
    onClose()
    navigate('/')
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  useEffect(() => {
    onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  return (
    <div
      className={`fixed inset-0 z-[75] transition-opacity duration-300 ease-emphasized ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!open}
    >
      <div className="absolute inset-0 bg-on-background/40 backdrop-blur-sm" onClick={onClose} />
      <aside
        className={`absolute top-0 right-0 flex h-full w-full max-w-sm flex-col bg-surface-container-lowest shadow-2xl transition-transform ${
          open ? 'translate-x-0 duration-[420ms] ease-out-soft' : 'translate-x-full duration-[260ms] ease-emphasized'
        }`}
        aria-label="Site menu"
      >
        <div className="flex h-16 items-center justify-between border-b border-outline-variant/30 px-margin-mobile">
          <Link to="/" className="flex min-w-0 items-center" onClick={onClose} aria-label="NextStepGuide home">
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="pressable flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container"
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-margin-mobile py-md">
          {sections.map((section) => {
            if (!section.children) {
              const active = pathIsActive(location.pathname, section.to)
              return (
                <div key={section.label} className="mb-4">
                  <Link
                    to={section.to}
                    aria-current={active ? 'page' : undefined}
                    className={
                      active
                        ? 'pressable flex items-center gap-3 rounded-xl bg-primary-container px-sm py-3 text-[17px] font-semibold text-on-primary-container'
                        : 'pressable flex items-center gap-3 rounded-xl px-sm py-3 text-[17px] font-semibold text-on-surface hover:bg-surface-container'
                    }
                  >
                    <Icon name={section.icon || 'home'} filled={active} />
                    {section.label}
                  </Link>
                </div>
              )
            }

            return (
              <div key={section.label} className="mb-6">
                <p className="mb-sm px-sm font-label-sm text-caption uppercase tracking-widest text-on-surface-variant">
                  {section.label}
                </p>
                <div className="flex flex-col gap-1">
                  {section.children.map((link) => {
                    const active = pathIsActive(location.pathname, link.to)
                    return (
                      <Link
                        key={link.to}
                        to={link.to}
                        aria-current={active ? 'page' : undefined}
                        className={
                          active
                            ? 'pressable flex items-center gap-3 rounded-xl bg-primary-container px-sm py-3 text-[17px] font-semibold text-on-primary-container'
                            : 'pressable flex items-center gap-3 rounded-xl px-sm py-3 text-[17px] font-semibold text-on-surface hover:bg-surface-container'
                        }
                      >
                        <Icon name={link.icon} filled={active} />
                        {link.label}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        <div className="flex flex-col gap-sm border-t border-outline-variant/30 px-margin-mobile py-md">
          {isLoggedIn ? (
            <button
              type="button"
              onClick={handleLogout}
              className="pressable w-full rounded-full border border-outline-variant py-3 text-center text-[16px] font-semibold text-[#14231a] hover:bg-surface-container"
            >
              Log out
            </button>
          ) : (
            <>
              <Link
                to="/signup"
                className="pressable w-full rounded-full bg-primary py-3 text-center text-[16px] font-semibold text-on-primary shadow-sm hover:shadow-md"
              >
                Create account
              </Link>
              <Link
                to="/login"
                className="pressable w-full rounded-full border border-outline-variant py-3 text-center text-[16px] font-semibold text-[#14231a] hover:bg-surface-container"
              >
                Log in
              </Link>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
