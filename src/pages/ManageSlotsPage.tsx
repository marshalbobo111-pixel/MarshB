import { useEffect, useState, type FormEvent } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { useParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import BackButton from '../components/BackButton'
import LoadingSpinner from '../components/LoadingSpinner'
import { db } from '../firebase'
import { formatDate, formatTime } from '../lib/format'
import { validateSlotRange, type SlotRange } from '../lib/slots'
import type { Booking, ViewingSlot } from '../types'

function ManageSlotsPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [slots, setSlots] = useState<ViewingSlot[]>([])
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [quickSlotCount, setQuickSlotCount] = useState(1)
  const [pendingSlots, setPendingSlots] = useState<SlotRange[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    if (!id || !user) return
    let active = true
    getDoc(doc(db, 'listings', id))
      .then((listing) => {
        if (!active) return
        if (!listing.exists() || listing.data().landlordId !== user.uid) {
          setErrorMessage('You can only manage slots for your own listing.')
          setLoading(false)
          return
        }
        setAuthorized(true)
      })
      .catch((error: unknown) => {
        console.error('Unable to verify listing ownership.', error)
        if (active) {
          setErrorMessage('Unable to load this listing. Please try again.')
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [id, user])

  useEffect(() => {
    if (!id || !authorized) return
    return onSnapshot(
      collection(db, 'listings', id, 'slots'),
      (snapshot) => {
        const upcoming = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }) as ViewingSlot)
          .filter((slot) => slot.startTime.toMillis() > Date.now())
          .sort((left, right) => left.startTime.toMillis() - right.startTime.toMillis())
        setSlots(upcoming)
        setLoading(false)
      },
      (error) => {
        console.error('Unable to load viewing slots.', error)
        setErrorMessage('Unable to load slots. Please try again.')
        setLoading(false)
      },
    )
  }, [id, authorized])

  useEffect(() => {
    if (!id || !authorized) return
    return onSnapshot(
      query(collection(db, 'bookings'), where('listingId', '==', id)),
      (snapshot) => {
        setBookings(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Booking))
      },
      (error) => {
        console.error('Unable to load slot booking details.', error)
        setErrorMessage('Unable to load renter details for booked slots.')
      },
    )
  }, [id, authorized])

  async function handleAddSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id) return

    // Viewing input is interpreted in Zimbabwe time (UTC+02:00).
    setErrorMessage('')
    const firstStart = new Date(`${date}T${startTime}:00+02:00`)
    const firstEnd = new Date(`${date}T${endTime}:00+02:00`)
    const duration = firstEnd.getTime() - firstStart.getTime()
    const existingRanges = slots.map((slot) => ({
      start: slot.startTime.toDate(),
      end: slot.endTime.toDate(),
    }))
    const generated: SlotRange[] = []

    for (let index = 0; index < quickSlotCount; index += 1) {
      const start = new Date(firstStart.getTime() + duration * index)
      const end = new Date(start.getTime() + duration)
      const validationError = validateSlotRange(start, end, [...existingRanges, ...generated])
      if (validationError) {
        setErrorMessage(`Slot ${index + 1}: ${validationError}`)
        setPendingSlots([])
        return
      }
      generated.push({ start, end })
    }
    setPendingSlots(generated)
  }

  async function handleConfirmSlots() {
    if (!id || pendingSlots.length === 0) return
    setSaving(true)
    setErrorMessage('')
    try {
      const batch = writeBatch(db)
      const slotsCollection = collection(db, 'listings', id, 'slots')
      pendingSlots.forEach((slot) => {
        const newSlot = doc(slotsCollection)
        batch.set(newSlot, {
          startTime: Timestamp.fromDate(slot.start),
          endTime: Timestamp.fromDate(slot.end),
          isBooked: false,
        })
      })
      await batch.commit()
      setDate('')
      setStartTime('')
      setEndTime('')
      setQuickSlotCount(1)
      setPendingSlots([])
    } catch (error) {
      console.error('Unable to add viewing slots.', error)
      setErrorMessage('Unable to add these slots. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(slot: ViewingSlot) {
    if (!id || slot.isBooked) return
    try {
      await deleteDoc(doc(db, 'listings', id, 'slots', slot.id))
    } catch (error) {
      console.error('Unable to delete viewing slot.', error)
      setErrorMessage('Unable to delete this slot. Please try again.')
    }
  }

  const groupedSlots = new Map<string, ViewingSlot[]>()
  slots.forEach((slot) => {
    const dateLabel = formatDate(slot.startTime)
    const group = groupedSlots.get(dateLabel) ?? []
    group.push(slot)
    groupedSlots.set(dateLabel, group)
  })
  const activeBookingBySlot = new Map(
    bookings
      .filter((booking) => booking.status === 'pending' || booking.status === 'confirmed')
      .map((booking) => [booking.slotId, booking]),
  )
  const hasLegacySlots = slots.some((slot) => {
    const duration = (slot.endTime.toMillis() - slot.startTime.toMillis()) / 60_000
    return duration < 15 || duration > 240
  })

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <BackButton fallbackTo="/landlord" />
      <section className="rounded-xl bg-white p-5 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-green-950">Manage viewing slots</h1>
        <form onSubmit={handleAddSlot} className="mt-6 grid gap-3 sm:grid-cols-4">
          <label className="text-sm font-medium text-gray-700">
            Date
            <input type="date" required value={date} onChange={(event) => { setPendingSlots([]); setDate(event.target.value) }} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Start
            <input type="time" required value={startTime} onChange={(event) => { setPendingSlots([]); setStartTime(event.target.value) }} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            End
            <input type="time" required value={endTime} onChange={(event) => { setPendingSlots([]); setEndTime(event.target.value) }} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Quick-add count
            <input type="number" min={1} max={12} required value={quickSlotCount} onChange={(event) => { setPendingSlots([]); setQuickSlotCount(Math.min(12, Math.max(1, Number(event.target.value)))) }} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <button type="submit" disabled={saving} className="rounded-lg bg-green-600 px-4 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-60 sm:col-span-4">
            Review slots
          </button>
        </form>

        {pendingSlots.length > 0 && (
          <section aria-label="Slot preview" className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4">
            <h2 className="font-semibold text-green-950">Confirm {pendingSlots.length} viewing slot{pendingSlots.length === 1 ? '' : 's'}</h2>
            <ul className="mt-2 space-y-1 text-sm text-green-900">
              {pendingSlots.map((slot, index) => (
                <li key={`${slot.start.getTime()}-${index}`}>
                  {formatDate(Timestamp.fromDate(slot.start))}: {formatTime(Timestamp.fromDate(slot.start))} – {formatTime(Timestamp.fromDate(slot.end))}
                </li>
              ))}
            </ul>
            <button type="button" onClick={handleConfirmSlots} disabled={saving} className="mt-4 rounded-lg bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-60">
              {saving ? 'Adding...' : `Confirm and add ${pendingSlots.length} slot${pendingSlots.length === 1 ? '' : 's'}`}
            </button>
          </section>
        )}

        {errorMessage && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}

        <h2 className="mt-8 font-semibold text-green-950">Upcoming slots</h2>
        {loading ? (
          <LoadingSpinner label="Loading slots..." className="mt-3" />
        ) : !authorized && !errorMessage ? (
          <p role="status" className="mt-3 text-sm text-gray-600">Checking listing access...</p>
        ) : slots.length === 0 ? (
          <p className="mt-3 rounded-lg bg-green-50 p-4 text-sm text-gray-600">No upcoming viewing slots. Add one above.</p>
        ) : (
          <>
            {hasLegacySlots && (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                Some older slots are outside the recommended 15–240 minute range. Newly created slots are checked.
              </p>
            )}
            {Array.from(groupedSlots, ([dateLabel, dateSlots]) => (
              <section key={dateLabel} className="mt-4">
                <h3 className="border-b border-gray-100 py-2 text-sm font-semibold text-green-900">{dateLabel}</h3>
                <ul className="divide-y divide-gray-100">
                  {dateSlots.map((slot) => {
                    const booking = activeBookingBySlot.get(slot.id)
                    return (
                      <li key={slot.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{formatTime(slot.startTime)} – {formatTime(slot.endTime)}</p>
                          {slot.isBooked && booking && (
                            <p className="mt-1 text-sm text-gray-600">
                              Requested by {booking.renterName}{booking.renterPhone ? ` · ${booking.renterPhone}` : ''}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`rounded-full px-3 py-1 text-xs font-medium ${slot.isBooked ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800'}`}>
                            {slot.isBooked ? 'Booked' : 'Free'}
                          </span>
                          {!slot.isBooked && (
                            <button type="button" onClick={() => handleDelete(slot)} className="text-sm font-medium text-red-700 hover:text-red-800">Delete</button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </>
        )}
      </section>
    </main>
  )
}

export default ManageSlotsPage
