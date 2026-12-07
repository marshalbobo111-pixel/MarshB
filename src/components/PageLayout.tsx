import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import PageBackground, { type BackgroundVariant } from './PageBackground'
import Navbar from './Navbar'
import BackButton from './BackButton'
import { useAuth } from '../AuthContext'
import { Icon } from './Icon'
import Toast from './Toast'
import Footer from './Footer'
import { prefetchRoute } from '../lib/routePrefetch'

type Breadcrumb = { label: string; to?: string }

function getBreadcrumbs(pathname: string, search: string, role?: string): Breadcrumb[] {
  if (pathname === '/browse') {
    if (role === 'landlord') return [{ label: 'My listings', to: '/landlord' }]
    if (role === 'admin') return [{ label: 'Listings', to: '/admin?tab=listings' }]
    return [{ label: 'Home', to: '/' }, { label: 'Browse' }]
  }
  if (pathname === '/signup') return [{ label: 'Home', to: '/' }, { label: 'Sign up' }]
  if (pathname === '/login') return [{ label: 'Home', to: '/' }, { label: 'Log in' }]
  if (/^\/listings\/[^/]+$/.test(pathname)) {
    if (role === 'landlord') return [{ label: 'My listings', to: '/landlord' }, { label: 'Listing details' }]
    if (role === 'admin') return [{ label: 'Listings', to: '/admin?tab=listings' }, { label: 'Listing details' }]
    return [{ label: 'Home', to: '/' }, { label: 'Browse', to: '/browse' }, { label: 'Listing details' }]
  }
  if (pathname === '/landlord') return [{ label: 'My listings' }]
  if (pathname === '/landlord/listings/new') {
    return [{ label: 'My listings', to: '/landlord' }, { label: 'Add a listing' }]
  }
  if (/^\/landlord\/listings\/[^/]+\/edit$/.test(pathname)) {
    return [{ label: 'My listings', to: '/landlord' }, { label: 'Edit listing' }]
  }
  if (/^\/landlord\/listings\/[^/]+\/slots$/.test(pathname)) {
    return [{ label: 'My listings', to: '/landlord' }, { label: 'Manage viewing times' }]
  }
  if (pathname === '/renter') return [{ label: 'My viewings' }]
  if (pathname === '/admin') {
    const tab = new URLSearchParams(search).get('tab')
    return [{ label: tab === 'reports' ? 'Reports' : tab === 'listings' ? 'Listings' : 'Landlords' }]
  }
  if (pathname === '/notifications') return [{ label: 'Notifications' }]
  return [{ label: 'Home', to: '/' }, { label: 'Page not found' }]
}

function prefetchFromTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return
  const anchor = target.closest('a[href]')
  if (!(anchor instanceof HTMLAnchorElement)) return
  const destination = new URL(anchor.href)
  if (destination.origin === window.location.origin) prefetchRoute(destination.pathname)
}

function BackToTop({ enabled, hasBottomNavigation }: { enabled: boolean; hasBottomNavigation: boolean }) {
  const [visible, setVisible] = useState(() => window.scrollY > 500)

  useEffect(() => {
    if (!enabled) return
    function updateVisibility() {
      setVisible(window.scrollY > 500)
    }
    window.addEventListener('scroll', updateVisibility, { passive: true })
    return () => window.removeEventListener('scroll', updateVisibility)
  }, [enabled])

  if (!enabled || !visible) return null

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })}
      className={`fixed right-4 z-30 grid h-12 w-12 place-items-center rounded-full border border-green-200 bg-white text-green-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-green-50 focus-visible:ring-2 focus-visible:ring-green-700 ${
        hasBottomNavigation ? 'bottom-24 md:bottom-6' : 'bottom-6'
      }`}
    >
      <Icon name="arrow-left" size={19} className="rotate-90" />
    </button>
  )
}

function PageLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { profile, user } = useAuth()
  const state = location.state
  const toastMessage = state && typeof state === 'object' && 'toast' in state && typeof state.toast === 'string'
    ? state.toast
    : ''
  const fallbackTo = profile?.role === 'admin'
    ? '/admin'
    : profile?.role === 'landlord'
      ? '/landlord'
      : profile?.role === 'renter'
        ? '/renter'
        : '/'
  const dashboardFallback = fallbackTo
  const isDashboard = ['/landlord', '/renter', '/admin'].includes(location.pathname)
  const breadcrumbs = location.pathname === '/' ? [] : getBreadcrumbs(location.pathname, location.search, profile?.role)

  useEffect(() => {
    if (!location.hash) return
    const targetId = decodeURIComponent(location.hash.slice(1))
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.hash, location.key])

  const backgroundVariant: BackgroundVariant = location.pathname.startsWith('/admin') || (
    location.pathname === '/notifications' && profile?.role === 'admin'
  )
    ? 'admin'
    : location.pathname.startsWith('/landlord') || (
      ['/listings', '/notifications'].some((path) => location.pathname.startsWith(path)) && profile?.role === 'landlord'
    )
      ? 'landlord'
      : location.pathname.startsWith('/renter') || (
        ['/listings', '/notifications'].some((path) => location.pathname.startsWith(path)) && profile?.role === 'renter'
      )
        ? 'renter'
        : 'public'

  function dismissToast() {
    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: null,
    })
  }

  return (
    <div
      className="relative isolate flex min-h-screen flex-col text-green-950"
      onPointerOver={(event) => prefetchFromTarget(event.target)}
      onFocusCapture={(event) => prefetchFromTarget(event.target)}
      onTouchStart={(event) => prefetchFromTarget(event.target)}
    >
      <a href="#main-content" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold text-green-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <PageBackground variant={backgroundVariant} />
      <Navbar />
      {toastMessage && (
        <Toast message={toastMessage} type="success" onDismiss={dismissToast} />
      )}
      <div
        key={location.key}
        className={`page-transition relative z-10 flex-1 ${user ? 'pb-20 md:pb-0' : ''}`}
      >
        {breadcrumbs.length > 0 && (
          <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
            {!isDashboard && <BackButton fallbackTo={dashboardFallback} />}
            <nav aria-label="Breadcrumb" className="mb-4 flex min-h-6 items-center gap-2 text-sm text-slate-600">
              {breadcrumbs.map((crumb, index) => (
                <span key={`${crumb.label}-${index}`} className={`items-center gap-2 ${index < breadcrumbs.length - 1 ? 'hidden sm:inline-flex' : 'inline-flex'}`}>
                  {index > 0 && <span aria-hidden="true" className="hidden text-slate-400 sm:inline">/</span>}
                  {crumb.to ? (
                    <Link to={crumb.to} className="rounded-sm hover:text-green-800 hover:underline focus-visible:outline">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="font-semibold text-green-950">{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
          </div>
        )}
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
      </div>
      <Footer signedIn={Boolean(user)} role={profile?.role} />
      <BackToTop enabled={location.pathname === '/' || location.pathname === '/browse'} hasBottomNavigation={Boolean(user)} />
    </div>
  )
}

export default PageLayout
