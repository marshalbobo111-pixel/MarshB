import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth, type UserRole } from './AuthContext'

type ProtectedRouteProps = {
  requiredRole: UserRole
  children: ReactNode
}

function ProtectedRoute({ requiredRole, children }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-green-50 px-4 text-green-800">
        <p role="status" className="text-sm font-medium">Loading your account...</p>
      </main>
    )
  }

  if (!user || !profile) {
    return <Navigate to="/login" replace />
  }

  if (profile.role !== requiredRole) {
    return <Navigate to={profile.role === 'landlord' ? '/landlord' : '/renter'} replace />
  }

  return children
}

export default ProtectedRoute
