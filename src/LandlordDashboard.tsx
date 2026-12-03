import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

function LandlordDashboard() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [errorMessage, setErrorMessage] = useState('')

  async function handleLogout() {
    setErrorMessage('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setErrorMessage('We could not log you out. Please try again.')
    }
  }

  return (
    <main className="min-h-screen bg-green-50 px-4 py-10 sm:px-6">
      <section className="mx-auto max-w-3xl rounded-xl bg-white p-6 shadow-lg shadow-green-950/5 sm:p-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-green-700">Landlord dashboard</p>
            <h1 className="mt-2 text-2xl font-bold text-green-950">
              Welcome, {profile?.fullName}
            </h1>
            <p className="mt-1 text-sm capitalize text-gray-600">{profile?.role}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-green-700 px-4 py-2 text-sm font-semibold text-green-700 transition hover:bg-green-50"
          >
            Log out
          </button>
        </header>

        {errorMessage && <p role="alert" className="mt-4 text-sm text-red-700">{errorMessage}</p>}

        <section className="mt-8 rounded-lg bg-green-50 p-5">
          <h2 className="font-semibold text-green-950">My listings</h2>
          <p className="mt-2 text-sm text-gray-600">Your property listings will appear here.</p>
        </section>
      </section>
    </main>
  )
}

export default LandlordDashboard
