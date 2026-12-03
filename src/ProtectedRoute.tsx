import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth, type UserRole } from './AuthContext'
import LoadingSpinner from './components/LoadingSpinner'

type ProtectedRouteProps = {
  requiredRole?: UserRole
  children: ReactNode
}

function ProtectedRoute({ requiredRole, children }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <main className="grid min-h-[65vh] place-items-center px-4">
        <LoadingSpinner label="Loading your account..." />
      </main>
    )
  }

  if (!user || !profile) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && profile.role !== requiredRole) {
    const destination =
      profile.role === 'admin'
        ? '/admin'
        : profile.role === 'landlord'
          ? '/landlord'
          : '/renter'
    return <Navigate to={destination} replace />
  }

  return children
}

export default ProtectedRoute
