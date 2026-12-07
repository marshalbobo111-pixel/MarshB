import { useState, type FormEvent } from 'react'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { Link, useSearchParams } from 'react-router-dom'
import { auth, db } from './firebase'
import type { UserRole } from './types'
import PageHeader from './components/PageHeader'
import { Icon } from './components/Icon'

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
  const [searchParams] = useSearchParams()
  const requestedRoleValue = searchParams.get('role')
  const requestedRole =
    requestedRoleValue === 'landlord' || requestedRoleValue === 'renter'
      ? requestedRoleValue
      : null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
      const profileSnapshot = await getDoc(doc(db, 'users', credential.user.uid))
      const profileRole = profileSnapshot.exists() ? profileSnapshot.data().role : null
      const actualRole: UserRole | null =
        profileRole === 'renter' || profileRole === 'landlord' || profileRole === 'admin'
          ? profileRole
          : null

      if (!actualRole) {
        await signOut(auth)
        setErrorMessage('Your account profile is missing. Please contact support.')
        setSubmitting(false)
        return
      }

      if (requestedRole && actualRole !== requestedRole) {
        await signOut(auth)
        const roleName = actualRole === 'admin' ? 'admin' : actualRole
        setErrorMessage(`This account is registered as a ${roleName}. Use the ${roleName} login.`)
        setSubmitting(false)
        return
      }
      setSubmitting(false)
    } catch (error: unknown) {
      setErrorMessage(getLoginErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-12rem)] max-w-6xl grid-cols-1 items-stretch px-4 py-8 sm:px-6 md:grid-cols-2 md:py-12">
      <aside
        aria-label="Welcome to Mukoma Rent"
        className="relative hidden min-h-[620px] overflow-hidden rounded-l-3xl bg-cover bg-center md:block"
        style={{ backgroundImage: "linear-gradient(145deg, rgba(5,46,22,.86), rgba(6,78,59,.55)), url('https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-green-950/50 via-transparent to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-10 text-white lg:p-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">Mukoma Rent</p>
          <h2 className="mt-4 max-w-md text-4xl font-semibold leading-tight">Your next chapter starts with feeling at home.</h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">Come back to your viewings, listings and the homes you’ve saved.</p>
        </div>
      </aside>
      <section className="fade-up mx-auto w-full max-w-md self-center rounded-2xl border border-white/80 bg-white/95 p-6 shadow-2xl shadow-green-950/10 sm:p-8 md:max-w-none md:rounded-l-none md:rounded-r-3xl md:p-10">
        <PageHeader
          compact
          icon="key"
          title={requestedRole ? `Log in as a ${requestedRole}` : 'Welcome back'}
          subtitle="Sign in and pick up where you left off."
        />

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
            <span className="relative mt-1 block">
              <Icon name="lock" size={18} className="absolute left-3 top-3 text-slate-400" />
              <input
                type={passwordVisible ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-11 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
              />
              <button type="button" aria-label={passwordVisible ? 'Hide password' : 'Show password'} title={passwordVisible ? 'Hide password' : 'Show password'} onClick={() => setPasswordVisible((visible) => !visible)} className="absolute right-2 top-2 rounded-lg p-1 text-slate-500">
                <Icon name={passwordVisible ? 'eye-off' : 'eye'} size={18} />
              </button>
            </span>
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
          <Link to="/signup" className="font-semibold text-green-700 hover:text-green-800">
            Create an account
          </Link>
        </p>
      </section>
    </main>
  )
}

export default Login
