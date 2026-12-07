import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { AuthProvider, useAuth, type UserRole } from './AuthContext'
import Login from './Login'
import ProtectedRoute from './ProtectedRoute'
import Signup from './Signup'
import PageLayout from './components/PageLayout'
import LoadingSpinner from './components/LoadingSpinner'
import BrowsePage from './pages/BrowsePage'
import Landing from './pages/Landing'

const LandlordDashboard = lazy(() => import('./LandlordDashboard'))
const RenterDashboard = lazy(() => import('./RenterDashboard'))
const ListingFormPage = lazy(() => import('./pages/ListingFormPage'))
const ManageSlotsPage = lazy(() => import('./pages/ManageSlotsPage'))
const ListingDetailPage = lazy(() => import('./pages/ListingDetailPage'))
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function dashboardPath(role: UserRole) {
  if (role === 'admin') return '/admin'
  return role === 'landlord' ? '/landlord' : '/renter'
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth()
  const location = useLocation()

  if (loading && location.pathname !== '/' && location.pathname !== '/browse') {
    return <LoadingPage />
  }

  if (user && profile) {
    const requestedRole = new URLSearchParams(location.search).get('role')
    if (
      location.pathname === '/login' &&
      (requestedRole === 'landlord' || requestedRole === 'renter') &&
      profile.role !== requestedRole
    ) {
      return children
    }

    const state = location.state
    const requestedPath =
      typeof state === 'object' &&
      state !== null &&
      'from' in state &&
      typeof state.from === 'string' &&
      state.from.startsWith('/')
        ? state.from
        : dashboardPath(profile.role)
    const returnTo = requestedPath.split(/[?#]/, 1)[0] === '/browse' && profile.role !== 'renter'
      ? dashboardPath(profile.role)
      : requestedPath
    return <Navigate to={returnTo} replace />
  }

  return children
}

function BrowseRoute() {
  const { user, profile, loading } = useAuth()
  if (loading) return <LoadingPage />
  if (user && profile?.role === 'landlord') return <Navigate to="/landlord" replace />
  if (user && profile?.role === 'admin') return <Navigate to="/admin" replace />
  return <BrowsePage />
}

function LoadingPage() {
  return (
    <main className="grid min-h-[65vh] place-items-center px-4">
      <LoadingSpinner label="Loading your account..." />
    </main>
  )
}

function ScrollManager() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const positions = useRef(new Map<string, number>())

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = previousRestoration
    }
  }, [])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const position = navigationType === 'POP' ? positions.current.get(location.key) ?? 0 : 0
      window.scrollTo({ top: position, behavior: 'instant' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.key, navigationType])

  useEffect(() => {
    function savePosition() {
      positions.current.set(location.key, window.scrollY)
    }
    window.addEventListener('scroll', savePosition, { passive: true })
    return () => window.removeEventListener('scroll', savePosition)
  }, [location.key])

  return null
}

function AppRoutes() {
  return (
    <Suspense fallback={<LoadingPage />}>
      <Routes>
      <Route
        path="/"
        element={<PublicRoute><Landing /></PublicRoute>}
      />
      <Route path="/browse" element={<BrowseRoute />} />
      <Route
        path="/signup"
        element={<PublicRoute><Signup /></PublicRoute>}
      />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route path="/listings/:id" element={<ListingDetailPage />} />
      <Route
        path="/landlord"
        element={
          <ProtectedRoute requiredRole="landlord">
            <LandlordDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/landlord/listings/new"
        element={
          <ProtectedRoute requiredRole="landlord">
            <ListingFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/landlord/listings/:id/edit"
        element={
          <ProtectedRoute requiredRole="landlord">
            <ListingFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/landlord/listings/:id/slots"
        element={
          <ProtectedRoute requiredRole="landlord">
            <ManageSlotsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/renter"
        element={
          <ProtectedRoute requiredRole="renter">
            <RenterDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollManager />
        <PageLayout>
          <AppRoutes />
        </PageLayout>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
