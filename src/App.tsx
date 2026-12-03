import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth, type UserRole } from './AuthContext'
import LandlordDashboard from './LandlordDashboard'
import Login from './Login'
import ProtectedRoute from './ProtectedRoute'
import RenterDashboard from './RenterDashboard'
import Signup from './Signup'
import PageLayout from './components/PageLayout'
import LoadingSpinner from './components/LoadingSpinner'
import ListingFormPage from './pages/ListingFormPage'
import ManageSlotsPage from './pages/ManageSlotsPage'
import BrowsePage from './pages/BrowsePage'
import ListingDetailPage from './pages/ListingDetailPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import NotificationsPage from './pages/NotificationsPage'
import NotFoundPage from './pages/NotFoundPage'
import Landing from './pages/Landing'

function dashboardPath(role: UserRole) {
  if (role === 'admin') return '/admin'
  return role === 'landlord' ? '/landlord' : '/renter'
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) {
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
    const returnTo =
      typeof state === 'object' &&
      state !== null &&
      'from' in state &&
      typeof state.from === 'string' &&
      state.from.startsWith('/')
        ? state.from
        : dashboardPath(profile.role)
    return <Navigate to={returnTo} replace />
  }

  return children
}

function LoadingPage() {
  return (
    <main className="grid min-h-[65vh] place-items-center px-4">
      <LoadingSpinner label="Loading your account..." />
    </main>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<PublicRoute><Landing /></PublicRoute>}
      />
      <Route path="/browse" element={<BrowsePage />} />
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
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PageLayout>
          <AppRoutes />
        </PageLayout>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
