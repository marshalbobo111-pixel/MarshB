import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { useAuth } from '../AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { Icon } from '../components/Icon'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import Toast from '../components/Toast'
import { db } from '../firebase'
import { formatDate, formatTime } from '../lib/format'
import {
  formatSlotLength,
  MAX_SLOT_MINUTES,
  MIN_SLOT_MINUTES,
  validateSlotRange,
  type SlotRange,
} from '../lib/slots'
import type { Booking, Listing, ViewingSlot } from '../types'

type SlotMode = 'window' | 'count'
type PreviewSlot = SlotRange & { date: string; skipReason?: string }

const slotLengthOptions = [30, 60, 90, 120]
const breakOptions = [0, 30, 60]
const MAX_SLOTS_PER_DATE = 48

function makeDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+02:00`)
}

function localDateValue(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Harare',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function nextDates(startDate: string, amount: number): string[] {
  const [year, month, day] = startDate.split('-').map(Number)
  return Array.from({ length: amount }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day + index))
    return date.toISOString().slice(0, 10)
  })
}

function shortDateLabel(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Africa/Harare',
  }).format(makeDateTime(date, '12:00'))
}

function dateValue(value: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Africa/Harare',
  }).format(value)
}

function slotRange(slot: ViewingSlot): SlotRange {
  return { start: slot.startTime.toDate(), end: slot.endTime.toDate() }
}

function ManageSlotsPage() {
  const { id } = useParams<{ id: string }>()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [listing, setListing] = useState<Listing | null>(null)
  const [slots, setSlots] = useState<ViewingSlot[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(() => Date.now())
  const [todayDate] = useState(localDateValue)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [hasCreatedSlots, setHasCreatedSlots] = useState(false)
  const [mode, setMode] = useState<SlotMode>('window')
  const [selectedDates, setSelectedDates] = useState<string[]>(() => [localDateValue()])
  const [additionalDate, setAdditionalDate] = useState('')
  const [windowStart, setWindowStart] = useState('')
  const [windowEnd, setWindowEnd] = useState('')
  const [firstStart, setFirstStart] = useState('')
  const [slotLength, setSlotLength] = useState(60)
  const [breakLength, setBreakLength] = useState(0)
  const [slotCount, setSlotCount] = useState('1')
  const [deleteTarget, setDeleteTarget] = useState<ViewingSlot | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let disposed = false
    let unsubscribeSlots: (() => void) | undefined
    let unsubscribeBookings: (() => void) | undefined

    async function loadListing() {
      if (!id || !user) return
      try {
        const listingSnapshot = await getDoc(doc(db, 'listings', id))
        if (disposed) return
        if (!listingSnapshot.exists()) {
          setErrorMessage('We could not find this listing.')
          setLoading(false)
          return
        }

        const listingData = { id: listingSnapshot.id, ...listingSnapshot.data() } as Listing
        if (listingData.landlordId !== user.uid || profile?.role !== 'landlord') {
          navigate('/landlord', { replace: true })
          return
        }

        setListing(listingData)
        unsubscribeSlots = onSnapshot(
          query(collection(db, 'listings', id, 'slots'), orderBy('startTime', 'asc')),
          (snapshot) => {
            setSlots(snapshot.docs.map((slotDoc) => ({
              id: slotDoc.id,
              ...slotDoc.data(),
            } as ViewingSlot)))
            setLoading(false)
          },
          (error) => {
            console.error('Unable to load viewing slots.', error)
            setErrorMessage('We could not load the viewing times. Please try again.')
            setLoading(false)
          },
        )
        unsubscribeBookings = onSnapshot(
          query(collection(db, 'bookings'), where('landlordId', '==', user.uid)),
          (snapshot) => {
            setBookings(snapshot.docs.map((bookingDoc) => ({
              id: bookingDoc.id,
              ...bookingDoc.data(),
            } as Booking)))
          },
          (error) => {
            console.error('Unable to load booked renter details.', error)
            setErrorMessage('Viewing times loaded, but renter names could not be loaded.')
          },
        )
      } catch (error) {
        if (disposed) return
        console.error('Unable to load listing for slot management.', error)
        setErrorMessage('We could not open this listing. Please try again.')
        setLoading(false)
      }
    }

    void loadListing()
    return () => {
      disposed = true
      unsubscribeSlots?.()
      unsubscribeBookings?.()
    }
  }, [id, navigate, profile?.role, user])

  const existingRanges = useMemo(() => slots.map(slotRange), [slots])
  const datesForChips = useMemo(() => nextDates(todayDate, 14), [todayDate])
  const preview = useMemo(() => {
    const items: PreviewSlot[] = []
    if (selectedDates.length === 0) return { items, error: 'Choose at least one date.' }
    if (mode === 'window' && (!windowStart || !windowEnd)) {
      return { items, error: 'Choose a window start and end time.' }
    }
    if (mode === 'count' && !firstStart) {
      return { items, error: 'Choose the first start time.' }
    }

    let countPerDate = 0
    if (mode === 'window') {
      const sampleStart = makeDateTime(selectedDates[0], windowStart)
      const sampleEnd = makeDateTime(selectedDates[0], windowEnd)
      if (sampleEnd <= sampleStart) return { items, error: 'Choose a window end time after the start.' }
      const windowMinutes = (sampleEnd.getTime() - sampleStart.getTime()) / 60_000
      if (windowMinutes < slotLength) {
        return { items, error: 'This window is shorter than one slot. Pick a longer window or a shorter slot length.' }
      }
      countPerDate = Math.min(
        MAX_SLOTS_PER_DATE,
        Math.floor((windowMinutes + breakLength) / (slotLength + breakLength)),
      )
    } else {
      const parsedCount = Number(slotCount)
      if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > MAX_SLOTS_PER_DATE) {
        return { items, error: `Choose between 1 and ${MAX_SLOTS_PER_DATE} slots per date.` }
      }
      countPerDate = parsedCount
    }

    const candidateRanges: SlotRange[] = [...existingRanges]
    for (const date of selectedDates) {
      const firstTime = mode === 'window' ? windowStart : firstStart
      const initialStart = makeDateTime(date, firstTime)
      for (let index = 0; index < countPerDate; index += 1) {
        const start = new Date(initialStart.getTime() + index * (slotLength + breakLength) * 60_000)
        const end = new Date(start.getTime() + slotLength * 60_000)
        let skipReason: string | undefined
        const validationError = validateSlotRange(start, end, candidateRanges, now)
        if (validationError === 'Choose a future time for this viewing.') {
          skipReason = 'In the past'
        } else if (validationError === 'This viewing overlaps another slot. Choose a different time.') {
          skipReason = 'Overlaps another slot'
        } else if (validationError === 'A single viewing slot can be at most 2 hours long. If someone needs more time, they can book the next slot as well.') {
          skipReason = 'Longer than 2 hours'
        } else if (validationError === 'A viewing slot must be at least half an hour long.') {
          skipReason = 'Shorter than half an hour'
        } else if (validationError) {
          skipReason = validationError
        }
        items.push({ date: dateValue(start), start, end, skipReason })
        if (!skipReason) candidateRanges.push({ start, end })
      }
    }
    return { items, error: '' }
  }, [
    breakLength,
    existingRanges,
    firstStart,
    mode,
    now,
    selectedDates,
    slotCount,
    slotLength,
    windowEnd,
    windowStart,
  ])

  const createdPreview = preview.items.filter((item) => !item.skipReason)
  const skippedPreview = preview.items.filter((item) => item.skipReason)
  const previewDates = [...new Set(preview.items.map((item) => item.date))].sort()
  const previewByDate = previewDates.map((date) => ({
    date,
    items: preview.items.filter((item) => item.date === date),
  }))
  const modeTabs: { id: SlotMode; label: string; icon: 'calendar' | 'list' }[] = [
    { id: 'window', label: 'Time window', icon: 'calendar' },
    { id: 'count', label: 'Number of slots', icon: 'list' },
  ]

  function toggleDate(date: string) {
    setSelectedDates((current) => current.includes(date)
      ? current.filter((value) => value !== date)
      : [...current, date].sort())
    setStatusMessage('')
  }

  function addAdditionalDate() {
    if (!additionalDate) return
    setSelectedDates((current) => current.includes(additionalDate)
      ? current
      : [...current, additionalDate].sort())
    setAdditionalDate('')
    setStatusMessage('')
  }

  async function createSlots() {
    if (!id || saving || createdPreview.length === 0 || preview.error) return
    setSaving(true)
    setErrorMessage('')
    setStatusMessage('')
    try {
      for (let offset = 0; offset < createdPreview.length; offset += 400) {
        const batch = writeBatch(db)
        createdPreview.slice(offset, offset + 400).forEach((range) => {
          const slotRef = doc(collection(db, 'listings', id, 'slots'))
          batch.set(slotRef, {
            startTime: Timestamp.fromDate(range.start),
            endTime: Timestamp.fromDate(range.end),
            isBooked: false,
          })
        })
        await batch.commit()
      }

      const createdCount = createdPreview.length
      const skippedCount = skippedPreview.length
      const createdLabel = `${createdCount} slot${createdCount === 1 ? '' : 's'} created`
      setStatusMessage(`${createdLabel}, ${skippedCount} skipped.`)
      setHasCreatedSlots(true)
      setWindowStart('')
      setWindowEnd('')
      setFirstStart('')
      setSlotCount('1')
      setNow(Date.now())
    } catch (error) {
      console.error('Unable to create viewing slots.', error)
      setErrorMessage(error instanceof Error ? error.message : 'We could not create those viewing times. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteSlot(slot: ViewingSlot): Promise<boolean> {
    if (!id || slot.isBooked) return false
    setDeleting(true)
    setErrorMessage('')
    try {
      await deleteDoc(doc(db, 'listings', id, 'slots', slot.id))
      setDeleteTarget(null)
      setStatusMessage('Slot deleted.')
      setHasCreatedSlots(false)
      return true
    } catch (error) {
      console.error('Unable to delete viewing slot.', error)
      setErrorMessage('We could not delete that viewing time. Please try again.')
      return false
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <PageHeader icon="calendar" title="Opening viewing times" subtitle="Just a moment while we get things ready." />
        <LoadingSpinner label="Loading viewing times…" className="mt-6" />
      </main>
    )
  }

  if (!listing) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <PageHeader icon="calendar" title="We couldn’t open those times" subtitle="Please go back and try again." />
        <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-white p-5 text-red-800">{errorMessage}</p>
      </main>
    )
  }

  const upcomingSlots = slots.filter((slot) => slot.startTime.toMillis() > now)
  const legacySlotExists = upcomingSlots.some((slot) => {
    const length = (slot.endTime.toMillis() - slot.startTime.toMillis()) / 60_000
    return length < MIN_SLOT_MINUTES || length > MAX_SLOT_MINUTES
  })
  const slotsByDate = upcomingSlots.reduce<Record<string, ViewingSlot[]>>((groups, slot) => {
    const date = formatDate(slot.startTime)
    groups[date] = [...(groups[date] ?? []), slot]
    return groups
  }, {})
  const renterNames = new Map(
    bookings
      .filter((booking) => booking.listingId === listing.id)
      .map((booking) => [booking.slotId, booking.renterName]),
  )

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        icon="calendar"
        title="Manage viewing times"
        subtitle={`Choose when people can come and see ${listing.title}.`}
      />

      {errorMessage && <Toast key={`error-${errorMessage}`} message={errorMessage} type="error" onDismiss={() => setErrorMessage('')} />}
      {statusMessage && <Toast key={`success-${statusMessage}`} message={statusMessage} type="success" onDismiss={() => setStatusMessage('')} />}

      <section id="add-viewing-times" className="mb-8 rounded-2xl border border-green-100 bg-white p-5 shadow-lg shadow-emerald-950/5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-green-600 to-teal-500 text-white shadow-sm">
            <Icon name="calendar-plus" />
          </span>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-green-950">Add viewing times</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">Set one time or a whole day’s schedule. You can repeat the same pattern across a few dates.</p>
          </div>
        </div>

        <div className="relative mt-5 flex gap-2 overflow-x-auto border-b border-green-100" role="tablist" aria-label="Slot creation mode">
          {modeTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => { setMode(tab.id); setErrorMessage(''); setStatusMessage('') }}
              className={`relative inline-flex min-h-12 shrink-0 items-center gap-2 px-4 text-sm font-semibold transition-colors after:absolute after:bottom-[-1px] after:left-0 after:h-0.5 after:w-full after:bg-green-600 after:transition-transform after:duration-300 ${
                mode === tab.id ? 'text-green-900 after:scale-x-100' : 'text-slate-600 after:scale-x-0 hover:text-green-800'
              }`}
            >
              <Icon name={tab.icon} size={17} />{tab.label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <p className="text-sm font-semibold text-green-950">Choose dates</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
            {datesForChips.map((date) => {
              const selected = selectedDates.includes(date)
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleDate(date)}
                  className={`min-h-11 shrink-0 rounded-xl border px-3 text-sm font-semibold transition ${selected ? 'border-green-700 bg-green-700 text-white' : 'border-green-200 bg-white text-slate-700 hover:bg-green-50'}`}
                >
                  {shortDateLabel(date)}
                </button>
              )
            })}
          </div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="block text-sm font-medium text-slate-800">
              Add another date
              <input
                type="date"
                value={additionalDate}
                onChange={(event) => setAdditionalDate(event.target.value)}
                className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus-visible:ring-2 focus-visible:ring-green-700 sm:w-auto"
              />
            </label>
            <button type="button" disabled={!additionalDate} onClick={addAdditionalDate} className="min-h-11 rounded-xl border border-green-200 px-4 text-sm font-semibold text-green-900 hover:bg-green-50 disabled:opacity-50">
              Add date
            </button>
            <p className="text-sm text-slate-600 sm:ml-auto">{selectedDates.length} date{selectedDates.length === 1 ? '' : 's'} selected</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mode === 'window' ? (
            <>
              <label className="text-sm font-medium text-slate-800">
                Window starts
                <input type="time" value={windowStart} onChange={(event) => { setWindowStart(event.target.value); setStatusMessage('') }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus-visible:ring-2 focus-visible:ring-green-700" />
              </label>
              <label className="text-sm font-medium text-slate-800">
                Window ends
                <input type="time" value={windowEnd} onChange={(event) => { setWindowEnd(event.target.value); setStatusMessage('') }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus-visible:ring-2 focus-visible:ring-green-700" />
              </label>
            </>
          ) : (
            <>
              <label className="text-sm font-medium text-slate-800">
                First start time
                <input type="time" value={firstStart} onChange={(event) => { setFirstStart(event.target.value); setStatusMessage('') }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus-visible:ring-2 focus-visible:ring-green-700" />
              </label>
              <label className="text-sm font-medium text-slate-800">
                How many slots?
                <input type="number" min="1" max={MAX_SLOTS_PER_DATE} step="1" value={slotCount} onChange={(event) => { setSlotCount(event.target.value); setStatusMessage('') }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus-visible:ring-2 focus-visible:ring-green-700" />
              </label>
            </>
          )}
          <label className="text-sm font-medium text-slate-800">
            Slot length
            <select value={slotLength} onChange={(event) => { setSlotLength(Number(event.target.value)); setStatusMessage('') }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus-visible:ring-2 focus-visible:ring-green-700">
              {slotLengthOptions.map((minutes) => <option key={minutes} value={minutes}>{formatSlotLength(minutes)}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-800">
            Break between slots
            <select value={breakLength} onChange={(event) => { setBreakLength(Number(event.target.value)); setStatusMessage('') }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus-visible:ring-2 focus-visible:ring-green-700">
              {breakOptions.map((minutes) => <option key={minutes} value={minutes}>{minutes === 0 ? 'No break' : formatSlotLength(minutes)}</option>)}
            </select>
          </label>
        </div>

        {slotLength > MAX_SLOT_MINUTES && (
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
            A single viewing slot can be at most 2 hours long. If someone needs more time, they can book the next slot as well.
          </p>
        )}

        <div className="mt-5 rounded-2xl border border-green-100 bg-green-50/70 p-4">
          <h3 className="font-semibold text-green-950">Preview</h3>
          {preview.error && <p className="mt-2 text-sm text-red-800">{preview.error}</p>}
          {!preview.error && (
            <>
              <div className="mt-3 space-y-4">
                {previewByDate.map(({ date, items }) => items.length > 0 && (
                  <div key={date}>
                    <h4 className="mb-2 text-sm font-semibold text-green-950">{shortDateLabel(date)}</h4>
                    <ul className="space-y-1.5">
                      {items.map((item) => (
                        <li key={`${item.start.toISOString()}-${date}`} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${item.skipReason ? 'bg-slate-100 text-slate-600' : 'bg-white text-slate-800'}`}>
                          <span>{formatTime(item.start)} to {formatTime(item.end)}</span>
                          {item.skipReason && <span className="text-xs font-medium text-slate-600">Skipped: {item.skipReason}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {preview.items.length === 0 && <p className="text-sm text-slate-600">Choose a time pattern to see what will be added.</p>}
              </div>
            </>
          )}
          <p className="mt-4 text-sm font-semibold text-slate-800">
            {createdPreview.length} slot{createdPreview.length === 1 ? '' : 's'} will be created, {skippedPreview.length} skipped
          </p>
          <button
            type="button"
            onClick={() => void createSlots()}
            disabled={saving || createdPreview.length === 0 || Boolean(preview.error)}
            className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-green-700 to-emerald-600 px-5 font-semibold text-white shadow-sm transition hover:shadow-lg hover:shadow-green-700/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Creating...' : `Create ${createdPreview.length} slot${createdPreview.length === 1 ? '' : 's'}`}
          </button>
          {preview.error ? (
            <p className="mt-2 text-sm text-slate-600">Fix the required details above to enable creation.</p>
          ) : createdPreview.length === 0 && skippedPreview.length > 0 ? (
            <p className="mt-2 text-sm text-slate-600">All proposed times would be skipped. Choose a different date or time.</p>
          ) : createdPreview.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">Enter the times above to preview your viewing slots.</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-green-100 bg-white p-5 shadow-lg shadow-emerald-950/5 sm:p-6">
        <h2 className="text-xl font-bold tracking-tight text-green-950">Upcoming viewing times</h2>
        {legacySlotExists && (
          <p className="mb-4 mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
            Longer than 2 hours: please delete and re-create
          </p>
        )}
        {upcomingSlots.length === 0 ? (
          hasCreatedSlots ? (
            <p className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-900">Your new viewing times will appear here shortly.</p>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon="calendar"
                title="No viewing times yet"
                description="Choose a date and time pattern above, and renters will be able to request a visit."
                actionLabel="Add viewing times"
                to="#add-viewing-times"
              />
            </div>
          )
        ) : (
          <ul className="mt-4 space-y-5">
            {Object.entries(slotsByDate).map(([date, dateSlots]) => (
              <li key={date}>
                <h3 className="mb-2 font-semibold text-green-950">{date}</h3>
                <ul className="space-y-3">
                  {dateSlots.map((slot) => {
                    const start = slot.startTime.toDate()
                    const end = slot.endTime.toDate()
                    const duration = (end.getTime() - start.getTime()) / 60_000
                    const renterName = renterNames.get(slot.id)
                    return (
                      <li key={slot.id} className="flex flex-col gap-3 rounded-2xl border border-green-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">{formatTime(start)} to {formatTime(end)} ({formatSlotLength(duration)})</p>
                          {slot.isBooked && renterName && <p className="mt-1 text-sm text-slate-700">Booked by {renterName}</p>}
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusBadge status={slot.isBooked ? 'booked' : 'free'} />
                          {!slot.isBooked && (
                            <button type="button" onClick={() => setDeleteTarget(slot)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-800 hover:bg-red-50">
                              <Icon name="trash" size={16} />Delete
                            </button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}
        <Link to={`/landlord/listings/${id}/edit`} className="mt-5 inline-flex min-h-11 items-center font-semibold text-green-800 hover:text-green-950">
          Edit listing details
        </Link>
      </section>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this free viewing time?"
          description="Renters will no longer be able to request this time."
          confirmLabel="Delete slot"
          destructive
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void deleteSlot(deleteTarget)}
        />
      )}
    </main>
  )
}

export default ManageSlotsPage
