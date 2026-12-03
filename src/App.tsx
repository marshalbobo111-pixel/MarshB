import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth, type UserRole } from './AuthContext'
import LandlordDashboard from './LandlordDashboard'
import Login from './Login'
import ProtectedRoute from './ProtectedRoute'
import RenterDashboard from './RenterDashboard'
import Signup from './Signup'

function dashboardPath(role: UserRole) {
  return role === 'landlord' ? '/landlord' : '/renter'
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return <LoadingPage />
  }

  if (user && profile) {
    return <Navigate to={dashboardPath(profile.role)} replace />
  }

  return children
}

function LoadingPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-green-50 px-4 text-green-800">
      <p role="status" className="text-sm font-medium">Loading your account...</p>
    </main>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicRoute>
            <Signup />
          </PublicRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/landlord"
        element={
          <ProtectedRoute requiredRole="landlord">
            <LandlordDashboard />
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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
