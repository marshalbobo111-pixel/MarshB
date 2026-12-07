import { useEffect, useState } from 'react'
import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from './AuthContext'
import ListingCard from './components/ListingCard'
import ReviewForm from './components/ReviewForm'
import LoadingSpinner from './components/LoadingSpinner'
import EmptyState from './components/EmptyState'
import PageHeader from './components/PageHeader'
import StatusBadge from './components/StatusBadge'
import StatCard from './components/StatCard'
import ConfirmDialog from './components/ConfirmDialog'
import Toast from './components/Toast'
import useSavedListings from './hooks/useSavedListings'
import { db } from './firebase'
import { formatDateTime, formatMoney, relativeDayLabel, timeGreeting } from './lib/format'
import { buildWhatsAppLink, formatZimPhone } from './lib/phone'
import { displayCity } from './lib/locations'
import type { Booking, Listing, Review } from './types'
import { Icon } from './components/Icon'

type DashboardTab = 'viewings' | 'saved'
type BookingGroup = { bookings: Booking[] }
type ViewingFilter = 'upcoming' | 'past' | null

function groupConsecutiveBookings(bookings: Booking[]): BookingGroup[] {
  const sorted = [...bookings].sort((a, b) => a.slotStart.toMillis() - b.slotStart.toMillis())
  const groups: BookingGroup[] = []
  for (const booking of sorted) {
    const previousGroup = groups[groups.length - 1]
    const previous = previousGroup?.bookings[previousGroup.bookings.length - 1]
    if (
      previous
      && previous.listingId === booking.listingId
      && previous.status === booking.status
      && previous.slotEnd.toMillis() === booking.slotStart.toMillis()
    ) {
      previousGroup.bookings.push(booking)
    } else {
      groups.push({ bookings: [booking] })
    }
  }
  return groups
}

function RenterDashboard() {
  const { user, profile } = useAuth()
  const { savedIds, loading: savedLoading, errorMessage: savedError, toggleSaved } = useSavedListings()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [reviewedBookingIds, setReviewedBookingIds] = useState<Set<string>>(new Set())
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab: DashboardTab = searchParams.get('tab') === 'saved' ? 'saved' : 'viewings'
  const [viewingFilter, setViewingFilter] = useState<ViewingFilter>(null)
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [bookingsError, setBookingsError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [currentTime, setCurrentTime] = useState(() => Date.now())

  function selectTab(tab: DashboardTab) {
    setSearchParams({ tab }, { replace: true })
  }

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db, 'bookings'), where('renterId', '==', user.uid)),
      (snapshot) => {
        const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Booking)
        const activeValues = values.filter((booking) => booking.status !== 'cancelled')
        const cancelledValues = values.filter((booking) => booking.status === 'cancelled')
        activeValues.sort((left, right) => right.slotStart.toMillis() - left.slotStart.toMillis())
        setBookings(activeValues)
        setLoading(false)
        if (cancelledValues.length > 0) {
          cancelledValues.forEach((booking) => {
            void runTransaction(db, async (transaction) => {
              const bookingRef = doc(db, 'bookings', booking.id)
              const bookingSnapshot = await transaction.get(bookingRef)
              if (!bookingSnapshot.exists()) return
              const slotRef = doc(db, 'listings', booking.listingId, 'slots', booking.slotId)
              const slotSnapshot = await transaction.get(slotRef)
              if (slotSnapshot.exists()) transaction.update(slotRef, { isBooked: false })
              transaction.delete(bookingRef)
            }).catch((error: unknown) => console.error('Unable to clean a cancelled viewing.', error))
          })
        }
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

  async function cancelBooking(booking: Booking): Promise<boolean> {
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
        const notificationRef = doc(collection(db, 'notifications'))
        transaction.set(notificationRef, {
          userId: booking.landlordId,
          message: `${booking.renterName} cancelled ${booking.listingTitle} on ${formatDateTime(booking.slotStart)}.`,
          link: '/landlord?tab=requests',
          type: 'viewing_cancelled',
          isRead: false,
          createdAt: serverTimestamp(),
        })
        transaction.delete(bookingRef)
      })
      setStatusMessage('Viewing cancelled and its slot is available again.')
      return true
    } catch (error) {
      console.error('Unable to cancel viewing.', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to cancel this viewing.')
      return false
    } finally {
      setBusyId('')
    }
  }

  const savedListings = listings.filter((listing) => savedIds.has(listing.id))
  const upcomingBookings = bookings.filter((booking) => booking.slotEnd.toMillis() > currentTime && booking.status !== 'completed')
  const pastBookings = bookings.filter((booking) => booking.status === 'completed' || booking.slotEnd.toMillis() <= currentTime)
  const upcomingGroups = groupConsecutiveBookings(upcomingBookings)
  const pastGroups = groupConsecutiveBookings(pastBookings)
  const viewingSections: { label: 'Upcoming' | 'Past'; groups: BookingGroup[] }[] = viewingFilter === 'upcoming'
    ? [{ label: 'Upcoming', groups: upcomingGroups }]
    : viewingFilter === 'past'
      ? [{ label: 'Past', groups: pastGroups }]
      : [{ label: 'Upcoming', groups: upcomingGroups }, { label: 'Past', groups: pastGroups }]
  const nextBooking = [...upcomingBookings].sort((a, b) => a.slotStart.toMillis() - b.slotStart.toMillis())[0]
  const nextListing = nextBooking ? listings.find((listing) => listing.id === nextBooking.listingId) : undefined
  const directionsAddress = nextListing?.streetAddress
    ? `${nextListing.streetAddress}, ${nextListing.suburb}, ${displayCity(nextListing.city)}, Zimbabwe`
    : nextListing ? `${nextListing.suburb}, ${displayCity(nextListing.city)}, Zimbabwe` : ''
  const nextListingUrl = nextListing
    ? `${window.location.origin}/listings/${nextListing.id}`
    : ''
  const nextWhatsApp = nextListing?.landlordPhone
    ? buildWhatsAppLink(nextListing.landlordPhone, nextListing.title, nextListingUrl)
    : null
  const nextPhone = nextListing?.landlordPhone ? formatZimPhone(nextListing.landlordPhone) : null

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        icon="key"
        title={`${timeGreeting()}, ${profile?.fullName?.split(' ')[0] ?? 'there'}`}
        subtitle="Your viewings and saved homes, all together."
        eyebrow="Renter dashboard"
      />

      <section className="relative mb-6 rounded-2xl border border-green-100 bg-white/95 p-5 shadow-sm">
        <h2 className="text-xl font-bold tracking-tight text-green-950">What’s next</h2>
        {nextBooking && nextListing ? (
          <>
            <Link to={`/listings/${nextBooking.listingId}`} className="mt-3 inline-block font-bold text-green-950 after:absolute after:inset-0 after:z-[1] after:rounded-2xl after:content-[''] hover:text-green-700 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-green-700">
              {nextBooking.listingTitle}
            </Link>
            <p className="mt-1 text-base text-slate-700">{relativeDayLabel(nextBooking.slotStart)} · {formatDateTime(nextBooking.slotStart)}</p>
            <p className="mt-1 text-base text-slate-700">
              {nextListing.streetAddress ? `${nextListing.streetAddress}, ` : ''}{nextListing.suburb}, {displayCity(nextListing.city)}
            </p>
            {nextPhone && <p className="mt-1 text-sm text-slate-600">Landlord: {nextPhone}</p>}
            <div className="relative z-10 mt-4 flex flex-wrap gap-3">
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(directionsAddress)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-green-200 px-4 font-semibold text-green-800"><Icon name="map-pin" size={17} />Get directions</a>
              {nextWhatsApp && <a href={nextWhatsApp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-green-200 px-4 font-semibold text-green-800"><Icon name="whatsapp" size={17} />Message on WhatsApp</a>}
            </div>
          </>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <p className="text-base leading-relaxed text-slate-700">When a home feels right, book a time to see it in person.</p>
            <Link to="/browse" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-700 px-4 font-semibold text-white"><Icon name="search" size={17} />Find your next home</Link>
          </div>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Upcoming viewings" value={upcomingBookings.length} icon="calendar" onClick={() => { selectTab('viewings'); setViewingFilter('upcoming') }} active={activeTab === 'viewings' && viewingFilter === 'upcoming'} />
        <StatCard label="Saved homes" value={savedIds.size} icon="heart" onClick={() => selectTab('saved')} active={activeTab === 'saved'} />
        <StatCard label="Completed viewings" value={pastBookings.filter((booking) => booking.status === 'completed').length} icon="check-circle" onClick={() => { selectTab('viewings'); setViewingFilter('past') }} active={activeTab === 'viewings' && viewingFilter === 'past'} />
      </div>

      <div className="relative mt-7 grid grid-cols-2 border-b border-green-100" role="tablist" aria-label="Renter dashboard">
        <span aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 w-1/2 bg-green-600 transition-transform duration-300" style={{ transform: activeTab === 'saved' ? 'translateX(100%)' : 'translateX(0)' }} />
        <button type="button" role="tab" aria-selected={activeTab === 'viewings'} onClick={() => { selectTab('viewings'); setViewingFilter(null) }} className={`inline-flex min-h-12 items-center justify-center gap-2 px-2 text-sm font-semibold ${activeTab === 'viewings' ? 'text-green-900' : 'text-slate-600'}`}><Icon name="calendar" size={17} />My viewings<span className="rounded-full bg-green-50 px-2 py-0.5 text-xs">{bookings.length}</span></button>
        <button type="button" role="tab" aria-selected={activeTab === 'saved'} onClick={() => selectTab('saved')} className={`inline-flex min-h-12 items-center justify-center gap-2 px-2 text-sm font-semibold ${activeTab === 'saved' ? 'text-green-900' : 'text-slate-600'}`}><Icon name="heart" size={17} />Saved<span className="rounded-full bg-green-50 px-2 py-0.5 text-xs">{savedIds.size}</span></button>
      </div>

      {errorMessage && <Toast key={`error-${errorMessage}`} message={errorMessage} type="error" onDismiss={() => setErrorMessage('')} />}
      {savedError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{savedError}</p>}
      {statusMessage && <Toast key={`success-${statusMessage}`} message={statusMessage} type="success" onDismiss={() => setStatusMessage('')} />}

      {activeTab === 'viewings' && (
        <section className="mt-5">
          {loading ? (
            <LoadingSpinner label="Loading your viewing requests..." className="py-8" />
          ) : bookingsError ? (
            <p role="alert" className="rounded-xl bg-amber-50 p-5 text-sm text-amber-900">{bookingsError}</p>
          ) : bookings.length === 0 ? (
            <EmptyState
              icon="calendar"
              title="No viewings lined up yet"
              description="When a home catches your eye, choose a time and send the landlord a request."
              actionLabel="Browse homes"
              to="/browse"
            />
          ) : (
            <div className="space-y-7">
              {viewingSections.map(({ label, groups }) => {
                return (
                  <section key={label} id={label.toLowerCase()}>
                    <h2 className="mb-3 text-xl font-bold tracking-tight text-green-950">{label}</h2>
                    {groups.length === 0 ? (
                      <p className="rounded-xl border border-green-100 bg-white/95 p-4 text-base text-slate-600">
                        {label === 'Upcoming' ? 'No upcoming viewings at the moment.' : 'Completed or past viewings will appear here.'}
                      </p>
                    ) : (
                    <ul className="space-y-3">
                    {groups.map((group) => {
                      const booking = group.bookings[0]
                      const lastBooking = group.bookings[group.bookings.length - 1]
                      const bookingListing = listings.find((listing) => listing.id === booking.listingId)
                      return (
                <li key={booking.id} className="rounded-2xl border border-green-100 bg-white/95 p-5 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <Link to={`/listings/${booking.listingId}`} className="font-semibold text-green-800 hover:underline">{booking.listingTitle}</Link>
                      {bookingListing && (
                        <>
                          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Icon name="map-pin" size={15} />{bookingListing.suburb}, {displayCity(bookingListing.city)}</p>
                          <p className="mt-2 text-base font-bold text-green-900">{formatMoney(bookingListing.rentAmount, bookingListing.currency)}<span className="ml-1 text-sm font-medium text-slate-600">per month</span></p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-950"><Icon name="bed" size={14} />{bookingListing.bedrooms} bed</span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-950"><Icon name="bath" size={14} />{bookingListing.bathrooms} bath</span>
                          </div>
                        </>
                      )}
                      <p className="mt-1 text-base font-semibold text-slate-700">{relativeDayLabel(booking.slotStart)}</p>
                      <p className="mt-1 text-sm text-slate-600">{formatDateTime(booking.slotStart)}{group.bookings.length > 1 ? ` to ${formatDateTime(lastBooking.slotEnd)} (${group.bookings.length} slots)` : ''}</p>
                      <span className="mt-2 inline-block"><StatusBadge status={booking.status} /></span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.bookings.map((item) => (
                        <span key={item.id} className="flex flex-wrap gap-2">
                          {(item.status === 'pending' || item.status === 'confirmed') && (
                            <button type="button" disabled={busyId === item.id} onClick={() => setCancelTarget(item)} className="min-h-11 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-700 disabled:opacity-50">Cancel viewing</button>
                          )}
                          {item.status === 'completed' && !reviewedBookingIds.has(item.id) && (
                            <button type="button" onClick={() => setReviewBooking(item)} className="min-h-11 rounded-xl bg-green-700 px-4 text-sm font-semibold text-white">Leave a review</button>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                  {group.bookings.map((item) => (
                    <div key={`${item.id}-review`}>
                      {reviewBooking?.id === item.id && (
                        <ReviewForm booking={item} onComplete={(message) => {
                          setReviewBooking(null)
                          if (message) setStatusMessage(message)
                        }} />
                      )}
                      {reviewedBookingIds.has(item.id) && <p className="mt-3 text-sm font-medium text-green-800">Review submitted</p>}
                    </div>
                  ))}
                </li>
                      )
                    })}
                    </ul>
                    )}
                  </section>
                )
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'saved' && (
        <section className="mt-5">
          {savedLoading ? (
            <LoadingSpinner label="Loading saved homes..." className="py-8" />
          ) : savedListings.length === 0 ? (
            <EmptyState
              icon="key"
              title="No saved homes for now"
              description="Save a home while you browse and it’ll be waiting here when you come back."
              actionLabel="Browse homes"
              to="/browse"
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedListings.map((listing, index) => (
                <ListingCard key={listing.id} listing={listing} animationDelay={index * 70} isVerified={listing.landlordVerified === true} isSaved onToggleSaved={(item) => void toggleSaved(item.id)} />
              ))}
            </div>
          )}
        </section>
      )}
      {cancelTarget && (
        <ConfirmDialog
          title="Cancel this viewing?"
          description="The landlord will be notified and this time will be available to other renters."
          confirmLabel="Cancel viewing"
          destructive
          busy={busyId === cancelTarget.id}
          onCancel={() => setCancelTarget(null)}
          onConfirm={async () => {
            if (await cancelBooking(cancelTarget)) setCancelTarget(null)
          }}
        />
      )}
    </main>
  )
}

export default RenterDashboard
