import { useState, type FormEvent } from 'react'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { Link } from 'react-router-dom'
import { auth } from './firebase'

function getLoginErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    switch (error.code) {
      case 'auth/invalid-email':
        return 'Please enter a valid email address.'
      case 'auth/user-not-found':
        return 'No account was found with that email address.'
      case 'auth/wrong-password':
        return 'That password is incorrect. Please try again.'
      case 'auth/invalid-credential':
        return 'The email or password is incorrect. Please try again.'
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.'
      case 'auth/network-request-failed':
        return 'A network error occurred. Check your connection and try again.'
      default:
        return 'We could not sign you in. Please try again.'
    }
  }
  return 'We could not sign you in. Please try again.'
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      setSubmitting(false)
    } catch (error: unknown) {
      setErrorMessage(getLoginErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-green-50 px-4 py-10">
      <section className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg shadow-green-950/5 sm:p-8">
        <p className="text-sm font-semibold text-green-700">Mukoma Rent</p>
        <h1 className="mt-2 text-2xl font-bold text-green-950">Welcome back</h1>
        <p className="mt-2 text-sm text-gray-600">Log in to manage your rentals and viewings.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-gray-700">
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </label>

          {errorMessage && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          New to Mukoma Rent?{' '}
          <Link to="/" className="font-semibold text-green-700 hover:text-green-800">
            Create an account
          </Link>
        </p>
      </section>
    </main>
  )
}

export default Login
