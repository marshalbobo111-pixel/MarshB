import { useState, type FormEvent } from 'react'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Link, useNavigate } from 'react-router-dom'
import type { SignupRole } from './types'
import { auth, db } from './firebase'

function Signup() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<SignupRole>('renter')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
      await setDoc(doc(db, 'users', credential.user.uid), {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        role,
        isVerified: false,
        createdAt: serverTimestamp(),
      })
      navigate(role === 'landlord' ? '/landlord' : '/renter', { replace: true })
    } catch (error: unknown) {
      console.error('Unable to complete signup.', error)
      setErrorMessage(
        'We could not complete your signup. Check your details and try again. If your account was created, contact support for help.',
      )
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-12rem)] max-w-6xl grid-cols-1 items-stretch px-4 py-8 sm:px-6 md:grid-cols-2 md:py-12">
      <aside
        aria-label="Find a home with Mukoma Rent"
        className="relative hidden min-h-[680px] overflow-hidden rounded-l-3xl bg-cover bg-center md:block"
        style={{ backgroundImage: "linear-gradient(145deg, rgba(5,46,22,.86), rgba(6,78,59,.55)), url('https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-green-950/50 via-transparent to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-10 text-white lg:p-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">A place to begin</p>
          <h2 className="mt-4 max-w-md text-4xl font-semibold leading-tight">Find a space for the life you’re building.</h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">Join a community making it easier to find and share homes across Zimbabwe.</p>
        </div>
      </aside>
      <section className="fade-up mx-auto w-full max-w-md self-center rounded-2xl border border-white/80 bg-white/85 p-6 shadow-2xl shadow-green-950/10 backdrop-blur-xl sm:p-8 md:max-w-none md:rounded-l-none md:rounded-r-3xl md:p-10">
        <p className="text-sm font-semibold text-green-700">Mukoma Rent</p>
        <h1 className="mt-2 text-2xl font-bold text-green-950">Create your account</h1>
        <p className="mt-2 text-sm text-gray-600">Find a home or share one with Zimbabwe.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-gray-700">
            Full name
            <input
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Phone number
            <input
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </label>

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
              autoComplete="new-password"
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </label>

          <label className="block text-sm font-medium text-gray-700">
            I am a
            <select
              value={role}
              onChange={(event) =>
                setRole(event.target.value === 'landlord' ? 'landlord' : 'renter')
              }
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            >
              <option value="renter">Renter</option>
              <option value="landlord">Landlord</option>
            </select>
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
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-green-700 hover:text-green-800">
            Log in
          </Link>
        </p>
      </section>
    </main>
  )
}

export default Signup
