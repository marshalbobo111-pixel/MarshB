import { useEffect, useState } from 'react'
import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  where,
} from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { useAuth } from './AuthContext'
import ListingCard from './components/ListingCard'
import ReviewForm from './components/ReviewForm'
import LoadingSpinner from './components/LoadingSpinner'
import useSavedListings from './hooks/useSavedListings'
import { db } from './firebase'
import { formatDateTime } from './lib/format'
import { createNotification } from './lib/notify'
import type { Booking, Listing, Review } from './types'

type DashboardTab = 'viewings' | 'saved'

function RenterDashboard() {
  const { user, profile } = useAuth()
  const { savedIds, loading: savedLoading, errorMessage: savedError, toggleSaved } = useSavedListings()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [reviewedBookingIds, setReviewedBookingIds] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<DashboardTab>('viewings')
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [bookingsError, setBookingsError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db, 'bookings'), where('renterId', '==', user.uid)),
      (snapshot) => {
        const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Booking)
        values.sort((left, right) => right.slotStart.toMillis() - left.slotStart.toMillis())
        setBookings(values)
        setLoading(false)
      },
      (error) => {
        console.error('Unable to load your viewings.', error)
        setBookingsError('Unable to load your viewing requests. Please try again later.')
        setLoading(false)
      },
    )
  }, [user])

  useEffect(() => onSnapshot(
    collection(db, 'listings'),
    (snapshot) => setListings(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Listing)),
    (error) => {
      console.error('Unable to load saved home details.', error)
      setErrorMessage('Unable to load saved homes right now.')
    },
  ), [])

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db, 'reviews'), where('renterId', '==', user.uid)),
      (snapshot) => {
        const reviews = snapshot.docs.map((item) => item.data() as Review)
        setReviewedBookingIds(new Set(reviews.map((review) => review.bookingId)))
      },
      (error) => {
        console.error('Unable to check your submitted reviews.', error)
      },
    )
  }, [user])

  async function cancelBooking(booking: Booking) {
    setBusyId(booking.id)
    setErrorMessage('')
    setStatusMessage('')
    try {
      await runTransaction(db, async (transaction) => {
        const bookingRef = doc(db, 'bookings', booking.id)
        const bookingSnapshot = await transaction.get(bookingRef)
        if (!bookingSnapshot.exists()) throw new Error('This viewing could not be found.')
        const current = bookingSnapshot.data()
        if (current.renterId !== user?.uid) throw new Error('You cannot cancel this viewing.')
        if (current.status !== 'pending' && current.status !== 'confirmed') {
          throw new Error('This viewing can no longer be cancelled.')
        }

        const slotRef = doc(db, 'listings', current.listingId, 'slots', current.slotId)
        const slotSnapshot = await transaction.get(slotRef)
        if (slotSnapshot.exists()) transaction.update(slotRef, { isBooked: false })
        transaction.update(bookingRef, { status: 'cancelled' })
      })
      setStatusMessage('Viewing cancelled and its slot released.')
      try {
        await createNotification(
          booking.landlordId,
          `${booking.renterName} cancelled the viewing for ${booking.listingTitle}.`,
          '/landlord?tab=requests',
          'viewing_cancelled',
        )
      } catch (error) {
        console.error('Viewing was cancelled, but landlord notification failed.', error)
        setStatusMessage('Viewing cancelled and its slot released, but the landlord notification could not be sent.')
      }
    } catch (error) {
      console.error('Unable to cancel viewing.', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to cancel this viewing.')
    } finally {
      setBusyId('')
    }
  }

  const savedListings = listings.filter((listing) => savedIds.has(listing.id))

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-green-700">Renter dashboard</p>
        <h1 className="mt-1 text-2xl font-bold text-green-950">Welcome, {profile?.fullName}</h1>
        <p className="mt-1 text-sm text-gray-600">Keep track of viewing requests and saved homes.</p>
      </header>

      <div className="mt-7 flex gap-2 border-b border-green-100" role="tablist" aria-label="Renter dashboard">
        <button type="button" role="tab" aria-selected={activeTab === 'viewings'} onClick={() => setActiveTab('viewings')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${activeTab === 'viewings' ? 'border-green-600 text-green-800' : 'border-transparent text-gray-500'}`}>My viewings</button>
        <button type="button" role="tab" aria-selected={activeTab === 'saved'} onClick={() => setActiveTab('saved')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${activeTab === 'saved' ? 'border-green-600 text-green-800' : 'border-transparent text-gray-500'}`}>Saved ({savedIds.size})</button>
      </div>

      {(errorMessage || savedError) && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage || savedError}</p>}
      {statusMessage && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{statusMessage}</p>}

      {activeTab === 'viewings' && (
        <section className="mt-5">
          {loading ? (
            <LoadingSpinner label="Loading your viewing requests..." className="py-8" />
          ) : bookingsError ? (
            <p role="alert" className="rounded-xl bg-amber-50 p-5 text-sm text-amber-900">{bookingsError}</p>
          ) : bookings.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center">
              <h2 className="font-semibold text-green-950">No viewings yet</h2>
              <p className="mt-2 text-sm text-gray-600">Browse homes and request a slot that works for you.</p>
              <Link to="/browse" className="mt-4 inline-block rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white">Browse homes</Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {bookings.map((booking) => (
                <li key={booking.id} className="rounded-xl bg-white p-4 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <Link to={`/listings/${booking.listingId}`} className="font-semibold text-green-800 hover:underline">{booking.listingTitle}</Link>
                      <p className="mt-1 text-sm text-gray-600">{formatDateTime(booking.slotStart)}</p>
                      <span className="mt-2 inline-block rounded-full bg-green-50 px-3 py-1 text-xs font-medium capitalize text-green-800">{booking.status}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(booking.status === 'pending' || booking.status === 'confirmed') && (
                        <button type="button" disabled={busyId === booking.id} onClick={() => cancelBooking(booking)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Cancel viewing</button>
                      )}
                      {booking.status === 'completed' && !reviewedBookingIds.has(booking.id) && (
                        <button type="button" onClick={() => setReviewBooking(booking)} className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white">Leave a review</button>
                      )}
                    </div>
                  </div>
                  {reviewBooking?.id === booking.id && (
                    <ReviewForm booking={booking} onComplete={(message) => {
                      setReviewBooking(null)
                      if (message) setStatusMessage(message)
                    }} />
                  )}
                  {reviewedBookingIds.has(booking.id) && <p className="mt-3 text-xs font-medium text-green-700">Review submitted</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === 'saved' && (
        <section className="mt-5">
          {savedLoading ? (
            <LoadingSpinner label="Loading saved homes..." className="py-8" />
          ) : savedListings.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center">
              <h2 className="font-semibold text-green-950">No saved homes</h2>
              <p className="mt-2 text-sm text-gray-600">Use the save button on a listing to keep it here.</p>
              <Link to="/browse" className="mt-4 inline-block rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white">Browse homes</Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} isVerified={listing.landlordVerified === true} isSaved onToggleSaved={(item) => void toggleSaved(item.id)} />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  )
}

export default RenterDashboard
