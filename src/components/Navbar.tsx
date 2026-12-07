import { useEffect, useRef, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { db } from '../firebase'
import { Icon, type IconName } from './Icon'
import ConfirmDialog from './ConfirmDialog'
import useFocusTrap from '../hooks/useFocusTrap'

type NavigationLink = {
  to: string
  label: string
  icon: IconName
}

function dashboardPath(role: 'renter' | 'landlord' | 'admin') {
  return role === 'admin' ? '/admin' : role === 'landlord' ? '/landlord' : '/renter'
}

function defaultTab(pathname: string) {
  if (pathname === '/landlord') return 'listings'
  if (pathname === '/renter') return 'viewings'
  if (pathname === '/admin') return 'landlords'
  return null
}

function linkIsActive(to: string, pathname: string, search: string) {
  const [targetPath, targetQuery = ''] = to.split('?')
  const pathMatches = pathname === targetPath ||
    (targetPath === '/landlord' && pathname.startsWith('/landlord/') && pathname !== '/landlord/listings/new') ||
    (targetPath === '/browse' && pathname.startsWith('/listings/'))
  if (!pathMatches) return false
  const targetTab = new URLSearchParams(targetQuery).get('tab') ?? defaultTab(targetPath)
  const currentTab = new URLSearchParams(search).get('tab') ?? defaultTab(pathname) ??
    (pathname !== targetPath && targetPath === '/landlord' ? defaultTab(targetPath) : null)
  return targetTab ? targetTab === currentTab : true
}

function Navbar() {
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadUserId, setUnreadUserId] = useState<string | null>(null)
  const [menuLocationKey, setMenuLocationKey] = useState<string | null>(null)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [hasScrolled, setHasScrolled] = useState(false)
  const mobileMenuRef = useRef<HTMLElement>(null)
  const menuOpen = menuLocationKey === location.key
  useFocusTrap(mobileMenuRef, menuOpen, () => setMenuLocationKey(null))

  useEffect(() => {
    function updateScrollState() {
      setHasScrolled(window.scrollY > 4)
    }
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  useEffect(() => {
    if (!user) {
      return
    }

    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
    )

    return onSnapshot(
      notificationsQuery,
      (snapshot) => {
        setUnreadUserId(user.uid)
        setUnreadCount(
          snapshot.docs.filter((notification) => notification.data().isRead === false).length,
        )
      },
      (error) => {
        console.error('Unable to load notification count.', error)
        setErrorMessage('Notification count is currently unavailable.')
      },
    )
  }, [user])

  const visibleUnreadCount = user?.uid === unreadUserId ? unreadCount : 0
  const role = profile?.role
  const dashboardTo = role === 'admin' || role === 'landlord' || role === 'renter'
    ? dashboardPath(role)
    : '/browse'
  const displayName = profile?.fullName ?? user?.email?.split('@')[0] ?? 'Your account'
  const links: NavigationLink[] = role === 'admin'
    ? [
      { to: '/admin?tab=landlords', label: 'Landlords', icon: 'users' },
      { to: '/admin?tab=reports', label: 'Reports', icon: 'flag' },
      { to: '/admin?tab=listings', label: 'Listings', icon: 'home' },
    ]
    : role === 'landlord'
      ? [
        { to: '/landlord', label: 'My listings', icon: 'home' },
        { to: '/landlord?tab=requests', label: 'Viewing requests', icon: 'calendar' },
        { to: '/notifications', label: 'Notifications', icon: 'bell' },
      ]
      : role === 'renter'
        ? [
          { to: '/browse', label: 'Browse', icon: 'search' },
          { to: '/renter?tab=viewings', label: 'My viewings', icon: 'calendar' },
          { to: '/renter?tab=saved', label: 'Saved', icon: 'heart' },
          { to: '/notifications', label: 'Notifications', icon: 'bell' },
        ]
        : [
          { to: '/browse', label: 'Browse homes', icon: 'search' },
          { to: '/login', label: 'Log in', icon: 'log-in' },
          { to: '/signup', label: 'Sign up', icon: 'user-plus' },
        ]

  async function handleLogout() {
    setErrorMessage('')
    setLogoutBusy(true)
    try {
      await logout()
      setMenuLocationKey(null)
      setAvatarOpen(false)
      setLogoutDialogOpen(false)
      navigate('/', { replace: true, state: { toast: "You've been logged out" } })
    } catch (error) {
      console.error('Unable to log out.', error)
      setErrorMessage('We could not log you out. Please try again.')
    } finally {
      setLogoutBusy(false)
    }
  }

  function renderLink(link: NavigationLink, mobile = false) {
    const active = linkIsActive(link.to, location.pathname, location.search)
    return (
      <Link
        key={link.to}
        to={link.to}
        aria-current={active ? 'page' : undefined}
        onClick={() => {
          setMenuLocationKey(null)
          setAvatarOpen(false)
        }}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
          active
            ? 'bg-green-50 text-green-900'
            : 'text-slate-700 hover:bg-green-50 hover:text-green-900'
        } ${mobile ? 'w-full justify-start' : ''}`}
      >
        <Icon name={link.icon} size={17} />
        {link.label}
        {link.label === 'Notifications' && visibleUnreadCount > 0 && (
          <span className="ml-auto rounded-full bg-green-600 px-2 py-0.5 text-xs text-white">
            {visibleUnreadCount}
          </span>
        )}
      </Link>
    )
  }

  function openLogoutDialog() {
    setMenuLocationKey(null)
    setAvatarOpen(false)
    setLogoutDialogOpen(true)
  }

  function toggleMobileMenu() {
    setMenuLocationKey(menuOpen ? null : location.key)
  }

  return (
    <>
      <header className={`sticky top-0 z-30 border-b border-white/60 bg-white/90 backdrop-blur-xl transition-shadow ${hasScrolled ? 'shadow-md shadow-green-950/10' : ''}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="whitespace-nowrap text-lg font-bold tracking-tight text-green-800"
            onClick={() => setMenuLocationKey(null)}
          >
            Mukoma Rent
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {links.map((link) => renderLink(link))}
            {user && profile && (
              <div className="relative ml-2">
                <button
                  type="button"
                  aria-expanded={avatarOpen}
                  aria-haspopup="menu"
                  onClick={() => setAvatarOpen((open) => !open)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-green-100 bg-white px-3 py-2 text-left hover:bg-green-50"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-green-100 text-sm font-bold text-green-900">
                    {displayName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-36">
                    <span className="block truncate text-sm font-semibold text-green-950">{displayName}</span>
                    <span className="mt-0.5 inline-flex rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-green-800">{profile.role}</span>
                  </span>
                  <Icon name="chevron-down" size={16} />
                </button>
                {avatarOpen && (
                  <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-52 rounded-xl border border-green-100 bg-white p-2 shadow-lg">
                    <Link to={dashboardTo} role="menuitem" onClick={() => setAvatarOpen(false)} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-green-50">
                      <Icon name="layout-dashboard" size={17} />My dashboard
                    </Link>
                    <button type="button" role="menuitem" onClick={openLogoutDialog} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50">
                      <Icon name="log-out" size={17} />Log out
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>

          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={toggleMobileMenu}
            className="rounded-lg border border-green-100 px-3 py-2 text-sm font-semibold text-green-800 md:hidden"
          >
            <span className="inline-flex items-center gap-2">
              <Icon name={menuOpen ? 'x' : 'menu'} size={18} />
              {menuOpen ? 'Close' : 'Menu'}
            </span>
            {user && visibleUnreadCount > 0 && (
              <span className="ml-2 rounded-full bg-green-600 px-2 py-0.5 text-xs text-white">
                {visibleUnreadCount}
              </span>
            )}
          </button>
        </div>

        {menuOpen && (
          <nav
            ref={mobileMenuRef}
            id="mobile-navigation"
            className="mobile-menu-enter space-y-1 border-t border-green-100 bg-white px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            {links.map((link) => renderLink(link, true))}
            {user && profile && (
              <>
                <p className="px-3 pt-2 text-xs font-semibold text-slate-600">{displayName} · <span className="capitalize">{profile.role}</span></p>
                <Link to={dashboardTo} onClick={() => setMenuLocationKey(null)} className="inline-flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-green-50">
                  <Icon name="layout-dashboard" size={17} />My dashboard
                </Link>
                <button type="button" onClick={openLogoutDialog} className="inline-flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-700 hover:bg-red-50">
                  <Icon name="log-out" size={17} />Log out
                </button>
              </>
            )}
          </nav>
        )}
        {errorMessage && (
          <p role="status" className="border-t border-amber-100 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
            {errorMessage}
          </p>
        )}
      </header>

      {user && role && (
        <MobileBottomNavigation
          role={role}
          unreadCount={visibleUnreadCount}
          pathname={location.pathname}
          search={location.search}
        />
      )}

      {logoutDialogOpen && (
        <ConfirmDialog
          title="Log out?"
          description="Are you sure you want to log out of Mukoma Rent?"
          cancelLabel="Stay logged in"
          confirmLabel="Yes, log out"
          destructive
          busy={logoutBusy}
          onCancel={() => setLogoutDialogOpen(false)}
          onConfirm={() => void handleLogout()}
        />
      )}
    </>
  )
}

function MobileBottomNavigation({
  role,
  unreadCount,
  pathname,
  search,
}: {
  role: 'renter' | 'landlord' | 'admin'
  unreadCount: number
  pathname: string
  search: string
}) {
  const items: NavigationLink[] = role === 'renter'
    ? [
      { to: '/browse', label: 'Browse', icon: 'search' },
      { to: '/renter?tab=viewings', label: 'Viewings', icon: 'calendar' },
      { to: '/renter?tab=saved', label: 'Saved', icon: 'heart' },
      { to: '/notifications', label: 'Alerts', icon: 'bell' },
      { to: '/renter?tab=profile', label: 'Profile', icon: 'user' },
    ]
    : role === 'landlord'
      ? [
        { to: '/landlord', label: 'Listings', icon: 'home' },
        { to: '/landlord?tab=requests', label: 'Requests', icon: 'calendar' },
        { to: '/landlord/listings/new', label: 'Add', icon: 'plus' },
        { to: '/notifications', label: 'Alerts', icon: 'bell' },
        { to: '/landlord?tab=profile', label: 'Profile', icon: 'user' },
      ]
      : [
        { to: '/admin?tab=landlords', label: 'Landlords', icon: 'users' },
        { to: '/admin?tab=reports', label: 'Reports', icon: 'flag' },
        { to: '/admin?tab=listings', label: 'Listings', icon: 'home' },
        { to: '/notifications', label: 'Alerts', icon: 'bell' },
        { to: '/admin?tab=profile', label: 'Profile', icon: 'user' },
      ]

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-green-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgba(20,83,45,0.08)] md:hidden" aria-label="Mobile navigation">
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {items.map((item) => {
          const active = linkIsActive(item.to, pathname, search)
          return (
            <Link
              key={item.label}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
                active ? 'text-green-800' : 'text-slate-600'
              }`}
            >
              <span className="relative">
                <Icon name={item.icon} size={19} />
                {item.label === 'Alerts' && unreadCount > 0 && (
                  <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] leading-4 text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export default Navbar
