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
import { useAuth } from '../AuthContext'
import { db } from '../firebase'
import LoadingSpinner from './LoadingSpinner'
import { formatDateTime } from '../lib/format'
import { createNotification } from '../lib/notify'
import type { Booking, BookingStatus } from '../types'

const bookingGroups: BookingStatus[] = ['pending', 'confirmed', 'completed', 'cancelled']

function LandlordBookings() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db, 'bookings'), where('landlordId', '==', user.uid)),
      (snapshot) => {
        const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Booking)
        values.sort((left, right) => left.slotStart.toMillis() - right.slotStart.toMillis())
        setBookings(values)
        setLoading(false)
      },
      (error) => {
        console.error('Unable to load viewing requests.', error)
        setErrorMessage('Unable to load viewing requests. Please try again.')
        setLoading(false)
      },
    )
  }, [user])

  async function updateBooking(booking: Booking, status: 'confirmed' | 'cancelled' | 'completed') {
    setBusyId(booking.id)
    setErrorMessage('')
    try {
      // Keep booking status and slot availability in sync in one transaction.
      await runTransaction(db, async (transaction) => {
        const bookingRef = doc(db, 'bookings', booking.id)
        const bookingSnapshot = await transaction.get(bookingRef)
        if (!bookingSnapshot.exists()) throw new Error('This viewing request no longer exists.')
        const current = bookingSnapshot.data() as Booking
        if (current.landlordId !== user?.uid) throw new Error('You cannot update this viewing request.')
        if (status === 'confirmed' && current.status !== 'pending') {
          throw new Error('Only pending requests can be confirmed.')
        }
        if (status === 'cancelled' && current.status === 'cancelled') {
          throw new Error('This request has already been cancelled.')
        }
        if (status === 'completed' && current.slotEnd.toMillis() > Date.now()) {
          throw new Error('A viewing can only be completed after its end time.')
        }

        if (status === 'cancelled') {
          const slotRef = doc(db, 'listings', current.listingId, 'slots', current.slotId)
          const slotSnapshot = await transaction.get(slotRef)
          if (slotSnapshot.exists()) transaction.update(slotRef, { isBooked: false })
        }
        transaction.update(bookingRef, { status })
      })
      const messages = {
        confirmed: `Your viewing request for ${booking.listingTitle} was confirmed.`,
        cancelled: `Your viewing request for ${booking.listingTitle} was cancelled.`,
        completed: `Your viewing for ${booking.listingTitle} was marked completed.`,
      }
      const notificationType = status === 'confirmed'
        ? 'viewing_confirmed'
        : status === 'completed'
          ? 'viewing_completed'
          : booking.status === 'pending'
            ? 'viewing_declined'
            : 'viewing_cancelled'
      await createNotification(booking.renterId, messages[status], '/renter?tab=viewings', notificationType)
    } catch (error) {
      console.error('Unable to update viewing request.', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update this request.')
    } finally {
      setBusyId('')
    }
  }

  if (loading) return <LoadingSpinner label="Loading viewing requests..." className="py-6" />
  if (errorMessage && bookings.length === 0) return <p role="alert" className="py-6 text-sm text-red-700">{errorMessage}</p>

  return (
    <div className="space-y-6">
      {errorMessage && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
      {bookingGroups.map((status) => {
        const group = bookings.filter((booking) => booking.status === status)
        return (
          <section key={status}>
            <h2 className="font-semibold capitalize text-green-950">{status} ({group.length})</h2>
            {group.length === 0 ? (
              <p className="mt-2 text-sm text-gray-500">No {status} viewing requests.</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {group.map((booking) => (
                  <li key={booking.id} className="rounded-xl border border-green-100 bg-white p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <Link to={`/listings/${booking.listingId}`} className="font-semibold text-green-800 hover:underline">{booking.listingTitle}</Link>
                        <p className="mt-1 text-sm text-gray-700">{booking.renterName} · {booking.renterPhone}</p>
                        <p className="mt-1 text-sm text-gray-600">{formatDateTime(booking.slotStart)}</p>
                        {booking.note && <p className="mt-2 text-sm text-gray-600">Note: {booking.note}</p>}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {status === 'pending' && (
                          <>
                            <button type="button" disabled={busyId === booking.id} onClick={() => updateBooking(booking, 'confirmed')} className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Confirm</button>
                            <button type="button" disabled={busyId === booking.id} onClick={() => updateBooking(booking, 'cancelled')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Decline</button>
                          </>
                        )}
                        {status === 'confirmed' && (
                          <>
                            <button type="button" disabled={busyId === booking.id} onClick={() => updateBooking(booking, 'cancelled')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Cancel</button>
                            <button type="button" disabled={busyId === booking.id || booking.slotEnd.toMillis() > Date.now()} onClick={() => updateBooking(booking, 'completed')} className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Mark completed</button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

export default LandlordBookings
