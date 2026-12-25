import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../ui/Icon'
import BrandLogo from '../ui/BrandLogo'
import NotificationBell from './NotificationBell'
import ProfileMenu from './ProfileMenu'
import GlobalAssistant from './GlobalAssistant'
import DashboardMenu from './DashboardMenu'
import DashboardDrawer from './DashboardDrawer'
import { useAuth } from '../../context/AuthContext'
import { getDashboardMeta, groupNavItems } from '../../config/dashboardNav'

// The most specific menu item for this page, so only one is ever highlighted.
function activeItem(pathname, items) {
  return items
    .filter((item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0]
}

/**
 * Shared frame for every role's dashboard: a sidebar on laptops, a slide-in
 * menu on phones and tablets. Both come from the same `dashboardNav` config a
 * role's <Route>s are built from, so the menu can't drift from what's routable.
 */
export default function DashboardLayout({ role, children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  const meta = getDashboardMeta(role, user?.educationLevel)

  if (!user || !meta) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div role="status" className="flex items-center gap-3 text-[17px] text-on-surface-variant">
          <Icon name="progress_activity" className="animate-spin" /> Opening your dashboard…
        </div>
      </div>
    )
  }

  const { label, navItems, basePath } = meta
  const displayName = user.fullName || user.name || `${label} account`
  const current = activeItem(location.pathname, navItems)
  const account = navItems.filter((item) => item.group === 'Account')
  const groups = groupNavItems(navItems.filter((item) => item.group !== 'Account'))
  const settingsPath = account.find((item) => item.key === 'settings')?.to ?? `${basePath}/settings`
  const profilePath = account.find((item) => item.key === 'profile')?.to

  function handleLogout() {
    closeMenu()
    logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen bg-[#f6f8f3]">
      <a href="#dashboard-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-[#14231a] focus:shadow-lg">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-[276px] flex-col border-r border-[#e3e5dc] bg-white lg:flex">
        <div className="flex h-[72px] shrink-0 items-center px-5">
          <Link to="/" className="flex min-w-0 items-center" aria-label="NextStepGuide home"><BrandLogo size="sm" /></Link>
        </div>
        <DashboardMenu groups={groups} activeTo={current?.to} rememberScroll className="min-h-0 flex-1 px-3 pb-2 pt-1" />
        <div className="shrink-0 space-y-0.5 border-t border-[#e3e5dc] p-3">
          <Link to={settingsPath} aria-current={current?.to === settingsPath ? 'page' : undefined} className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 text-[16px] ${current?.to === settingsPath ? 'bg-[#e3f0d6] font-bold text-[#234708]' : 'font-medium text-[#2f3b30] hover:bg-[#f2f5ec]'}`}>
            <span className="flex w-9 justify-center"><Icon name="settings" className="text-[22px] text-primary" /></span> Settings
          </Link>
          <button type="button" onClick={handleLogout} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-[16px] font-medium text-[#2f3b30] hover:bg-[#fdecea] hover:text-error">
            <span className="flex w-9 justify-center"><Icon name="logout" className="text-[22px]" /></span> Log out
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-[276px]">
        <header className="glass-bar sticky top-0 z-40 flex h-16 items-center justify-between gap-3 !border-x-0 !border-t-0 border-b !border-b-[#e3e5dc] px-4 md:px-6 lg:h-[72px] lg:px-8">
          <Link to="/" className="flex min-w-0 items-center lg:hidden" aria-label="NextStepGuide home"><BrandLogo size="sm" /></Link>
          <p className="hidden min-w-0 truncate text-[18px] font-bold text-[#14231a] lg:block">{current?.label ?? label}</p>
          <div className="flex shrink-0 items-center gap-1 lg:gap-2">
            <NotificationBell />
            <div className="hidden lg:block">
              <ProfileMenu displayName={displayName} roleLabel={label} profilePicture={user.profile_picture} profilePath={profilePath} settingsPath={settingsPath} onLogout={handleLogout} />
            </div>
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-haspopup="dialog" aria-expanded={menuOpen} className="flex h-12 w-12 items-center justify-center rounded-full text-primary hover:bg-[#eef3e6] lg:hidden">
              <Icon name="menu" className="text-[28px]" />
            </button>
          </div>
        </header>

        <main id="dashboard-content" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 md:px-6 lg:px-8 lg:pt-8">
          <div key={location.pathname} className="page-enter">{children}</div>
        </main>
        <GlobalAssistant />
      </div>

      <DashboardDrawer open={menuOpen} onClose={closeMenu} groups={groups} account={account} activeTo={current?.to} displayName={displayName} roleLabel={label} picture={user.profile_picture} onLogout={handleLogout} />
    </div>
  )
}
