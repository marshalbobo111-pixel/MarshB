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
import EmptyState from './EmptyState'
import { formatDateTime, formatMoney } from '../lib/format'
import { createNotification } from '../lib/notify'
import type { Booking, BookingStatus, Listing } from '../types'
import StatusBadge from './StatusBadge'
import ConfirmDialog from './ConfirmDialog'
import { displayCity } from '../lib/locations'
import { Icon } from './Icon'
import Toast from './Toast'

const bookingGroups: BookingStatus[] = ['pending', 'confirmed', 'completed']

type LandlordBookingsProps = {
  listings: Listing[]
  onStatsChange?: (pending: number, upcoming: number) => void
}

function LandlordBookings({ listings, onStatsChange }: LandlordBookingsProps) {
  const { user } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [cancelTarget, setCancelTarget] = useState<{ booking: Booking; action: 'decline' | 'cancel' } | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    onStatsChange?.(
      bookings.filter((booking) => booking.status === 'pending').length,
      bookings.filter((booking) => booking.slotStart.toMillis() > now && booking.status === 'confirmed').length,
    )
  }, [bookings, now, onStatsChange])

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db, 'bookings'), where('landlordId', '==', user.uid)),
      (snapshot) => {
        const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Booking)
        const activeValues = values.filter((booking) => booking.status !== 'cancelled')
        activeValues.sort((left, right) => left.slotStart.toMillis() - right.slotStart.toMillis())
        setBookings(activeValues)
        setLoading(false)
        values.filter((booking) => booking.status === 'cancelled').forEach((booking) => {
          void runTransaction(db, async (transaction) => {
            const bookingRef = doc(db, 'bookings', booking.id)
            const bookingSnapshot = await transaction.get(bookingRef)
            if (!bookingSnapshot.exists()) return
            const slotRef = doc(db, 'listings', booking.listingId, 'slots', booking.slotId)
            const slotSnapshot = await transaction.get(slotRef)
            if (slotSnapshot.exists()) transaction.update(slotRef, { isBooked: false })
            transaction.delete(bookingRef)
          }).catch((error: unknown) => console.error('Unable to clean a cancelled viewing request.', error))
        })
      },
      (error) => {
        console.error('Unable to load viewing requests.', error)
        setErrorMessage('Unable to load viewing requests. Please try again.')
        setLoading(false)
      },
    )
  }, [user])

  async function updateBooking(booking: Booking, status: 'confirmed' | 'cancelled' | 'completed'): Promise<boolean> {
    setBusyId(booking.id)
    setErrorMessage('')
    setSuccessMessage('')
    let updated = false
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
          transaction.delete(bookingRef)
        } else {
          transaction.update(bookingRef, { status })
        }
      })
      updated = true
      const messages = {
        confirmed: `Your viewing request for ${booking.listingTitle} was confirmed.`,
        cancelled: `The landlord cancelled ${booking.listingTitle} on ${formatDateTime(booking.slotStart)}.`,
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
      setSuccessMessage(status === 'confirmed'
        ? 'Viewing confirmed.'
        : status === 'completed'
          ? 'Viewing marked as completed.'
          : booking.status === 'pending'
            ? 'Viewing request declined.'
            : 'Viewing cancelled.')
      return true
    } catch (error) {
      console.error('Unable to update viewing request.', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update this request.')
      return updated
    } finally {
      setBusyId('')
    }
  }

  if (loading) return <LoadingSpinner label="Loading viewing requests..." className="py-6" />
  if (errorMessage && bookings.length === 0) return <Toast message={errorMessage} type="error" onDismiss={() => setErrorMessage('')} />
  if (bookings.length === 0) {
    return <EmptyState icon="calendar" title="No viewing requests just yet" description="When a renter asks to visit, you’ll find their request here." actionLabel="Review your listings" to="/landlord?tab=listings" />
  }

  return (
    <div className="space-y-6">
      {errorMessage && <Toast key={errorMessage} message={errorMessage} type="error" onDismiss={() => setErrorMessage('')} />}
      {successMessage && <Toast key={successMessage} message={successMessage} type="success" onDismiss={() => setSuccessMessage('')} />}
      {bookingGroups.map((status) => {
        const group = bookings.filter((booking) => booking.status === status)
        return (
          <section key={status}>
            <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-green-950">
              <span>{status === 'pending' ? 'Needs your reply' : status === 'confirmed' ? 'Confirmed' : 'Completed'}</span>
              <span className="rounded-full bg-green-50 px-2.5 py-1 text-sm font-semibold text-green-800">{group.length}</span>
            </h2>
            {group.length === 0 ? (
              <p className="mt-2 rounded-xl bg-white/70 p-4 text-sm text-slate-600">
                {status === 'pending'
                  ? 'No new requests just now. We’ll show them here when a renter gets in touch.'
                  : `There are no ${status} viewings to show.`}
              </p>
            ) : (
              <ul className="mt-2 space-y-3">
                {group.map((booking) => {
                  const listing = listings.find((item) => item.id === booking.listingId)
                  return (
                    <li key={booking.id} className="fade-up rounded-2xl border border-green-100 bg-white/95 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <Link to={`/listings/${booking.listingId}`} className="font-semibold text-green-800 hover:underline">{booking.listingTitle}</Link>
                          {listing && (
                            <>
                              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Icon name="map-pin" size={15} />{listing.suburb}, {displayCity(listing.city)}</p>
                              <p className="mt-2 text-base font-bold text-green-900">{formatMoney(listing.rentAmount, listing.currency)}<span className="ml-1 text-sm font-medium text-slate-600">per month</span></p>
                              <div className="mt-2 flex flex-wrap gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-950"><Icon name="bed" size={14} />{listing.bedrooms} bed</span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-950"><Icon name="bath" size={14} />{listing.bathrooms} bath</span>
                              </div>
                            </>
                          )}
                          <div className="mt-2"><StatusBadge status={booking.status} /></div>
                          <p className="mt-2 text-base font-semibold text-green-950">{booking.renterName}</p>
                          <p className="mt-1 text-base text-slate-700">{formatDateTime(booking.slotStart)}</p>
                          <p className="mt-1 text-sm text-slate-600">{booking.renterPhone}</p>
                          {booking.note && <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm leading-relaxed text-slate-700">“{booking.note}”</p>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {status === 'pending' && (
                            <>
                              <button type="button" disabled={busyId === booking.id} onClick={() => updateBooking(booking, 'confirmed')} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-700 px-4 text-sm font-semibold text-white disabled:opacity-50"><Icon name="check" size={17} />Confirm viewing</button>
                              <button type="button" disabled={busyId === booking.id} onClick={() => setCancelTarget({ booking, action: 'decline' })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-700 disabled:opacity-50"><Icon name="x" size={17} />Decline</button>
                            </>
                          )}
                          {status === 'confirmed' && (
                            <>
                              <button type="button" disabled={busyId === booking.id} onClick={() => setCancelTarget({ booking, action: 'cancel' })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-700 disabled:opacity-50"><Icon name="x" size={17} />Cancel viewing</button>
                              <button type="button" disabled={busyId === booking.id || booking.slotEnd.toMillis() > Date.now()} onClick={() => updateBooking(booking, 'completed')} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-700 px-4 text-sm font-semibold text-white disabled:opacity-50"><Icon name="check-circle" size={17} />Mark as completed</button>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}
      {cancelTarget && (
        <ConfirmDialog
          title={cancelTarget.action === 'decline' ? 'Decline this viewing request?' : 'Cancel this viewing?'}
          description="The renter will be notified and the time will be opened for other renters."
          confirmLabel={cancelTarget.action === 'decline' ? 'Decline request' : 'Cancel viewing'}
          destructive
          busy={busyId === cancelTarget.booking.id}
          onCancel={() => setCancelTarget(null)}
          onConfirm={async () => {
            const updated = await updateBooking(cancelTarget.booking, 'cancelled')
            if (updated) setCancelTarget(null)
          }}
        />
      )}
    </div>
  )
}

export default LandlordBookings
