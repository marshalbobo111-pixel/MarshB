import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { db } from '../firebase'

function Navbar() {
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadUserId, setUnreadUserId] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) return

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

  async function handleLogout() {
    setErrorMessage('')
    try {
      await logout()
      setMenuOpen(false)
      navigate('/')
    } catch (error) {
      console.error('Unable to log out.', error)
      setErrorMessage('We could not log you out. Please try again.')
    }
  }

  const links =
    profile?.role === 'admin'
      ? [{ to: '/admin', label: 'Admin' }]
      : profile?.role === 'landlord'
        ? [{ to: '/landlord', label: 'My dashboard' }]
        : profile?.role === 'renter'
          ? [{ to: '/renter', label: 'My dashboard' }]
          : []

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-green-50 text-green-800' : 'text-gray-600 hover:bg-gray-50 hover:text-green-800'
    }`

  return (
    <header className="sticky top-0 z-30 border-b border-white/60 bg-white/70 backdrop-blur-xl shadow-sm shadow-green-950/5">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="whitespace-nowrap text-lg font-bold tracking-tight text-green-800"
          onClick={() => setMenuOpen(false)}
        >
          Mukoma Rent
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to="/browse" className={linkClass}>Browse homes</NavLink>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={linkClass}>{link.label}</NavLink>
          ))}
          {user ? (
            <>
              <NavLink to="/notifications" className={linkClass}>
                Notifications
                {visibleUnreadCount > 0 && (
                  <span className="ml-2 rounded-full bg-green-600 px-2 py-0.5 text-xs text-white">
                    {visibleUnreadCount}
                  </span>
                )}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-green-700 hover:bg-green-50"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>Log in</NavLink>
              <NavLink
                to="/signup"
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
              >
                Sign up
              </NavLink>
            </>
          )}
        </nav>

        <button
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded-lg border border-green-100 px-3 py-2 text-sm font-semibold text-green-800 md:hidden"
        >
          {menuOpen ? 'Close' : 'Menu'}
          {user && visibleUnreadCount > 0 && (
            <span className="ml-2 rounded-full bg-green-600 px-2 py-0.5 text-xs text-white">
              {visibleUnreadCount}
            </span>
          )}
        </button>
      </div>

      {menuOpen && (
        <nav className="space-y-1 border-t border-green-100 bg-white px-4 py-3 md:hidden" aria-label="Mobile navigation">
          <NavLink to="/browse" className={linkClass} onClick={() => setMenuOpen(false)}>Browse homes</NavLink>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={linkClass} onClick={() => setMenuOpen(false)}>
              {link.label}
            </NavLink>
          ))}
          {user ? (
            <>
              <NavLink to="/notifications" className={linkClass} onClick={() => setMenuOpen(false)}>
                Notifications
              </NavLink>
              <button type="button" onClick={handleLogout} className="block rounded-lg px-3 py-2 text-sm font-semibold text-green-700">
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass} onClick={() => setMenuOpen(false)}>Log in</NavLink>
              <NavLink to="/signup" className={linkClass} onClick={() => setMenuOpen(false)}>Sign up</NavLink>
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
  )
}

export default Navbar
