import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  Timestamp,
} from 'firebase/firestore'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import useSavedListings from '../hooks/useSavedListings'
import { db } from '../firebase'
import { formatDateTime, formatMoney } from '../lib/format'
import { createNotification } from '../lib/notify'
import { buildWhatsAppLink, formatZimPhone } from '../lib/phone'
import type { Listing, Review, ViewingSlot } from '../types'
import ListingImage from '../components/ListingImage'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import { Icon } from '../components/Icon'
import ConfirmDialog from '../components/ConfirmDialog'
import { displayCity } from '../lib/locations'
import { getPropertyTypeLabel } from '../lib/propertyTypes'

function ListingDetailPage() {
  const { id } = useParams()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const { savedIds, errorMessage: savedError, toggleSaved } = useSavedListings()
  const [listing, setListing] = useState<Listing | null>(null)
  const [slotState, setSlotState] = useState<{
    listingId: string
    slots: ViewingSlot[]
    loading: boolean
    error: string
  }>({ listingId: '', slots: [], loading: true, error: '' })
  const [reviews, setReviews] = useState<Review[]>([])
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [adminBusy, setAdminBusy] = useState(false)
  const [confirmAdminDelete, setConfirmAdminDelete] = useState(false)
  const selectedSlotRef = useRef('')
  const bookingInProgressRef = useRef(false)
  const slots = slotState.listingId === id ? slotState.slots : []
  const slotsLoading = Boolean(id) && (slotState.listingId !== id || slotState.loading)
  const slotsError = slotState.listingId === id ? slotState.error : ''
  const isOwner = Boolean(user && listing && user.uid === listing.landlordId)
  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : null

  useEffect(() => {
    if (!id) return
    return onSnapshot(
      doc(db, 'listings', id),
      (snapshot) => {
        if (!snapshot.exists()) {
          setListing(null)
          setErrorMessage('This home could not be found.')
          setLoading(false)
          return
        }
        const nextListing = { id: snapshot.id, ...snapshot.data() } as Listing
        setListing(nextListing)
        setActivePhotoIndex((current) => Math.min(current, Math.max(0, nextListing.photos.length - 1)))
        setLoading(false)
      },
      (error) => {
        console.error('Unable to load listing details.', error)
        setErrorMessage('Unable to load this listing. Please try again.')
        setLoading(false)
      },
    )
  }, [id])

  useEffect(() => {
    if (!id) return
    return onSnapshot(
      collection(db, 'listings', id, 'slots'),
      (snapshot) => {
        const available = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }) as ViewingSlot)
          .filter((slot) =>
            !slot.isBooked
            && slot.startTime.toMillis() > Date.now()
            && (slot.endTime.toMillis() - slot.startTime.toMillis()) <= 7200000
            && (slot.endTime.toMillis() - slot.startTime.toMillis()) >= 1800000
          )
          .sort((left, right) => left.startTime.toMillis() - right.startTime.toMillis())
        if (selectedSlotRef.current && !available.some((slot) => slot.id === selectedSlotRef.current)) {
          selectedSlotRef.current = ''
          setSelectedSlot('')
          if (!bookingInProgressRef.current) {
            setErrorMessage('Your selected slot is no longer available. Please choose another time.')
          }
        }
        setSlotState({ listingId: id, slots: available, loading: false, error: '' })
      },
      (error) => {
        console.error('Unable to load viewing slots.', error)
        setSlotState({
          listingId: id,
          slots: [],
          loading: false,
          error: 'Viewing slots are temporarily unavailable. Please try again later.',
        })
      },
    )
  }, [id])

  useEffect(() => {
    if (!listing) return
    return onSnapshot(
      query(collection(db, 'reviews'), where('listingId', '==', listing.id)),
      (snapshot) => {
        const values = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }) as Review)
          .sort((left, right) => right.createdAt.toMillis() - left.createdAt.toMillis())
        setReviews(values)
      },
      (error) => {
        console.error('Unable to load reviews.', error)
        setErrorMessage('Reviews are temporarily unavailable.')
      },
    )
  }, [listing])

  const formattedPhone = listing?.landlordPhone ? formatZimPhone(listing.landlordPhone) : null
  const whatsappUrl = listing?.landlordPhone && listing
    ? buildWhatsAppLink(listing.landlordPhone, listing.title, window.location.href)
    : null
  const detailPhotoThumbs = listing?.photos.map(
    (photo, index) => listing.photoThumbs?.[index] ?? photo,
  ) ?? []
  const mapAddress = listing
    ? user && listing.streetAddress
      ? `${listing.streetAddress}, ${listing.suburb}, ${displayCity(listing.city)}, Zimbabwe`
      : `${listing.suburb}, ${displayCity(listing.city)}, Zimbabwe`
    : ''
  const mapUrl = listing
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapAddress)}`
    : ''

  async function bookViewing() {
    if (!listing || !selectedSlot) {
      setErrorMessage('Choose an available viewing slot first.')
      return
    }
    if (!user || !profile) {
      navigate('/login', { state: { from: `/listings/${listing.id}` } })
      return
    }
    if (profile.role !== 'renter') {
      setErrorMessage(isOwner ? 'You cannot book a viewing for your own listing.' : 'Only renters can book viewings.')
      return
    }

    const selected = slots.find((slot) => slot.id === selectedSlot)
    if (!selected) {
      setErrorMessage('That slot is no longer available. Please choose another.')
      return
    }

    setSaving(true)
    setErrorMessage('')
    setSuccessMessage('')
    bookingInProgressRef.current = true
    const bookingRef = doc(collection(db, 'bookings'))
    const slotRef = doc(db, 'listings', listing.id, 'slots', selected.id)
    try {
      await runTransaction(db, async (transaction) => {
        const slotSnapshot = await transaction.get(slotRef)
        if (!slotSnapshot.exists()) throw new Error('That viewing slot no longer exists.')
        const slotData = slotSnapshot.data()
        if (slotData.isBooked === true) throw new Error('Sorry, that slot has just been booked. Choose another time.')
        const start = slotData.startTime as Timestamp
        const end = slotData.endTime as Timestamp
        if (start.toMillis() <= Date.now()) throw new Error('That viewing time has passed.')

        transaction.update(slotRef, { isBooked: true })
        transaction.set(bookingRef, {
          listingId: listing.id,
          listingTitle: listing.title,
          slotId: selected.id,
          slotStart: start,
          slotEnd: end,
          renterId: user.uid,
          renterName: profile.fullName,
          renterPhone: profile.phone,
          landlordId: listing.landlordId,
          status: 'pending',
          note: note.trim(),
          createdAt: serverTimestamp(),
        })
      })
      selectedSlotRef.current = ''
      setSelectedSlot('')
      setNote('')
      setSuccessMessage(`Your viewing request has been sent to ${listing.landlordName}.`)
      try {
        await createNotification(
          listing.landlordId,
          `New viewing request for ${listing.title}.`,
          '/landlord?tab=requests',
          'viewing_requested',
        )
      } catch (error) {
        console.error('Viewing was booked, but landlord notification failed.', error)
        setSuccessMessage('Your request was booked, but the landlord notification could not be sent.')
      }
    } catch (error) {
      console.error('Unable to book viewing.', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to book this viewing.')
    } finally {
      bookingInProgressRef.current = false
      setSaving(false)
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || !listing) {
      if (listing) navigate('/login', { state: { from: `/listings/${listing.id}` } })
      return
    }
    try {
      await addDoc(collection(db, 'reports'), {
        listingId: listing.id,
        reporterId: user.uid,
        reporterName: profile?.fullName ?? 'Mukoma Rent user',
        reason: reportReason.trim(),
        status: 'open',
        createdAt: serverTimestamp(),
      })
      setReportOpen(false)
      setReportReason('')
      setSuccessMessage('Thank you. Your report has been sent to our team.')
    } catch (error) {
      console.error('Unable to report listing.', error)
      setErrorMessage('Unable to send your report. Please try again.')
    }
  }

  function handleSaveListing() {
    if (!user) {
      navigate('/login', { state: { from: `/listings/${listing?.id}` } })
    } else if (profile?.role === 'renter' && listing) {
      void toggleSaved(listing.id)
    }
  }

  async function handleAdminVisibility() {
    if (!listing) return
    setAdminBusy(true)
    setErrorMessage('')
    try {
      await updateDoc(doc(db, 'listings', listing.id), {
        status: listing.status === 'hidden' ? 'active' : 'hidden',
      })
    } catch (error) {
      console.error('Unable to update listing visibility.', error)
      setErrorMessage('Unable to update listing visibility. Please try again.')
    } finally {
      setAdminBusy(false)
    }
  }

  async function handleAdminDelete(): Promise<boolean> {
    if (!listing) return false
    setAdminBusy(true)
    setErrorMessage('')
    try {
      const slotsSnapshot = await getDocs(collection(db, 'listings', listing.id, 'slots'))
      await Promise.all(slotsSnapshot.docs.map((slot) => deleteDoc(slot.ref)))
      await deleteDoc(doc(db, 'listings', listing.id))
      navigate('/admin', { replace: true })
      return true
    } catch (error) {
      console.error('Unable to delete listing.', error)
      setErrorMessage('Unable to delete this listing. Please try again.')
      return false
    } finally {
      setAdminBusy(false)
    }
  }

  if (loading) return <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6"><PageHeader icon="home" title="Opening this home" subtitle="Just a moment while we get the details." /><div className="grid min-h-[35vh] place-items-center"><LoadingSpinner label="Loading home details..." /></div></main>

  if (!listing) return <main className="mx-auto max-w-4xl px-4 py-12"><PageHeader icon="home" title="We couldn’t find this home" subtitle="It may have been removed or the link may be out of date." /><p role="alert" className="rounded-xl bg-white p-6 text-center text-gray-700">{errorMessage || 'This home could not be found.'}</p></main>
  if (listing.status !== 'active' && !isOwner && profile?.role !== 'admin') {
    return <main className="mx-auto max-w-4xl px-4 py-12"><PageHeader icon="home" title="This home isn’t available" subtitle="It may already have been rented or hidden by the landlord." /><p className="rounded-xl bg-white p-6 text-center text-gray-700">You can head back and look at other homes.</p></main>
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      {profile?.role === 'admin' ? (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-semibold text-amber-950">Admin view · This listing may be hidden from public browsing.</p>
            <div className="flex flex-wrap gap-2">
              <Link to="/admin" className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-900">Back to admin dashboard</Link>
              <button type="button" disabled={adminBusy} onClick={handleAdminVisibility} className="rounded-lg bg-amber-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{listing.status === 'hidden' ? 'Show listing' : 'Hide listing'}</button>
              <button type="button" disabled={adminBusy} onClick={() => setConfirmAdminDelete(true)} className="min-h-11 rounded-xl border border-red-300 px-4 text-sm font-semibold text-red-800 disabled:opacity-50">Delete listing</button>
            </div>
          </div>
        </div>
      ) : null}
      <PageHeader
        icon="home"
        title={listing.title}
        subtitle={`A closer look at this home in ${listing.suburb}, ${displayCity(listing.city)}.`}
      />
      {errorMessage && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
      {successMessage && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{successMessage}</p>}
      {savedError && <p role="alert" className="mt-3 text-sm text-red-700">{savedError}</p>}

      <section className="mt-5 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="overflow-hidden rounded-2xl border border-green-100 bg-white shadow-sm">
            {listing.photos[activePhotoIndex] ? (
              <ListingImage
                src={listing.photoMediums?.[activePhotoIndex] ?? listing.photos[activePhotoIndex]}
                alt={listing.title}
                eager={activePhotoIndex === 0}
                className="rounded-xl"
              />
            ) : <div className="grid aspect-[4/3] place-items-center text-slate-600">No photos have been added yet.</div>}
          </div>
          {listing.photos.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {detailPhotoThumbs.map((photo, index) => (
                <button key={`${photo}-${index}`} type="button" onClick={() => setActivePhotoIndex(index)} className={`w-20 shrink-0 overflow-hidden rounded-lg border-2 ${activePhotoIndex === index ? 'border-green-600' : 'border-transparent'}`}>
                  <ListingImage src={photo} alt={`View ${listing.title}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-green-700">{getPropertyTypeLabel(listing.propertyType)}</p>
              <p className="mt-1 text-sm text-slate-600">{listing.suburb}, {displayCity(listing.city)}</p>
            </div>
            {(!user || profile?.role === 'renter') && (
              <button type="button" aria-pressed={user ? savedIds.has(listing.id) : false} onClick={handleSaveListing} className="min-h-11 rounded-xl border border-green-200 px-4 text-sm font-semibold text-green-900">
                {user && savedIds.has(listing.id) ? '♥ Saved' : '♡ Save'}
              </button>
            )}
          </div>

          <p className="mt-5 text-2xl font-bold text-green-900">{formatMoney(listing.rentAmount, listing.currency)}<span className="ml-1 text-sm font-semibold text-slate-600">per month</span></p>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-green-50 p-3 text-center text-sm font-medium text-green-950">
            <span>{listing.bedrooms} bed</span><span>{listing.bathrooms} bath</span><span>{getPropertyTypeLabel(listing.propertyType)}</span>
          </div>
          {listing.depositAmount > 0 && <p className="mt-4 text-sm text-gray-700">Deposit: <strong>{formatMoney(listing.depositAmount, listing.currency)}</strong></p>}
          {listing.description && <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-700">{listing.description}</p>}
          {listing.rules && <div className="mt-4"><h2 className="font-semibold text-green-950">House rules</h2><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">{listing.rules}</p></div>}

          <div className="mt-5 border-t border-gray-100 pt-4">
            <h2 className="font-semibold text-green-950">Where is it?</h2>
            <p className="mt-2 text-sm text-slate-700">{listing.suburb}, {displayCity(listing.city)}</p>
            {listing.streetAddress && user ? (
              <div className="mt-1 text-sm text-slate-700">
                <p>{listing.streetAddress}</p>
                {listing.landmark && <p className="mt-1 text-slate-600">Nearby: {listing.landmark}</p>}
              </div>
            ) : listing.streetAddress && !user ? (
              <p className="mt-2 text-sm text-gray-600">
                <Link to="/login" state={{ from: `/listings/${listing.id}` }} className="font-semibold text-green-700 hover:underline">
                  Log in to see the full address
                </Link>
              </p>
            ) : (
              <p className="mt-1 text-sm text-slate-600">The landlord hasn’t added a street address yet.</p>
            )}
          </div>

          <div className="mt-5 border-t border-gray-100 pt-4">
            <p className="font-semibold text-green-950">{listing.landlordName}</p>
            {listing.landlordVerified === true && <span className="mt-1 inline-block rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">Verified landlord</span>}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl border border-green-200 px-4 text-sm font-semibold text-green-900">Open in Google Maps</a>
              {isOwner ? (
                <button type="button" disabled className="min-h-11 cursor-not-allowed rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600">
                  This is your listing
                </button>
              ) : whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-green-700 px-4 text-sm font-semibold text-white hover:bg-green-800">
                  Contact on WhatsApp
                </a>
              ) : (
                <p className="self-center text-sm text-slate-700">The landlord hasn’t added a contact number yet.</p>
              )}
            </div>
            {formattedPhone && <p className="mt-2 text-sm text-gray-600">Call or message: <a className="font-medium text-green-800" href={`tel:${formattedPhone.replace(/\s/g, '')}`}>{formattedPhone}</a></p>}
          </div>

          {profile?.role === 'renter' && !isOwner && (
            <div className="mt-5 border-t border-gray-100 pt-4">
              <h2 className="font-semibold text-green-950">Book a viewing</h2>
              {slotsLoading ? (
                <LoadingSpinner label="Checking available viewing times..." className="mt-2" />
              ) : slotsError ? (
                <p role="alert" className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{slotsError}</p>
              ) : slots.length === 0 ? (
                <div className="mt-3"><EmptyState icon="calendar" title="No viewing times just yet" description="Check back soon, or message the landlord to ask when you can visit." /></div>
              ) : (
                <>
                  <label className="mt-2 block text-sm text-gray-700">
                    Available time
                    <select value={selectedSlot} onChange={(event) => {
                      selectedSlotRef.current = event.target.value
                      setSelectedSlot(event.target.value)
                    }} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2">
                      <option value="">Choose a slot</option>
                      {slots.map((slot) => <option key={slot.id} value={slot.id}>{formatDateTime(slot.startTime)}</option>)}
                    </select>
                  </label>
                  <label className="mt-3 block text-sm text-gray-700">
                    Note (optional)
                    <textarea rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </label>
                  <button type="button" disabled={saving} onClick={bookViewing} className="mt-3 w-full rounded-lg bg-green-600 px-4 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-60">
                    {saving ? 'Requesting...' : 'Request viewing'}
                  </button>
                </>
              )}
            </div>
          )}
          {!user && (
            <div className="mt-5 border-t border-gray-100 pt-4">
              <Link
                to="/login?role=renter"
                state={{ from: `/listings/${listing.id}` }}
                className="block rounded-lg bg-green-600 px-4 py-2.5 text-center font-semibold text-white hover:bg-green-700"
              >
                Log in as a renter to book a viewing
              </Link>
            </div>
          )}
        </aside>
      </section>

      <section className="mt-8 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div>
          <h2 className="text-xl font-bold text-green-950">Renter reviews</h2>
          <p className="mt-1 text-sm text-gray-600">
            {averageRating === null ? 'No reviews yet.' : `${averageRating.toFixed(1)} out of 5 · ${reviews.length} review${reviews.length === 1 ? '' : 's'}`}
          </p>
          {reviews.length ? (
            <ul className="mt-4 space-y-3">
              {reviews.map((review) => (
                <li key={review.id} className="rounded-xl bg-white p-4">
                  <div className="flex justify-between gap-2">
                    <p className="font-semibold text-gray-900">{review.renterName}</p>
                    <span className="flex items-center gap-1 text-sm text-amber-700">
                      {review.rating}/5
                      <Icon name="star" size={14} filled />
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">{review.comment}</p>
                </li>
              ))}
            </ul>
          ) : <div className="mt-3"><EmptyState icon="key" title="No reviews just yet" description="Renters can leave a review after they’ve completed a viewing." /></div>}
        </div>

        <div className="rounded-xl bg-white p-5">
          <h2 className="font-semibold text-green-950">Something not right?</h2>
          {reportOpen ? (
            <form onSubmit={submitReport} className="mt-3 space-y-3">
              <label className="block text-sm text-gray-700">Reason for report
                <textarea required maxLength={1000} value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
              </label>
              <button type="submit" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white">Send report</button>
              <button type="button" onClick={() => setReportOpen(false)} className="ml-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Cancel</button>
            </form>
          ) : (
            <button type="button" onClick={() => {
              if (!user) navigate('/login', { state: { from: `/listings/${listing.id}` } })
              else setReportOpen(true)
            }} className="mt-3 text-sm font-semibold text-red-700 hover:underline">
              Report this listing
            </button>
          )}
        </div>
      </section>
      {confirmAdminDelete && (
        <ConfirmDialog
          title={`Delete “${listing.title}”?`}
          description="This will also remove its viewing times. This action can’t be undone."
          confirmLabel="Delete listing"
          destructive
          busy={adminBusy}
          onCancel={() => setConfirmAdminDelete(false)}
          onConfirm={async () => {
            if (await handleAdminDelete()) setConfirmAdminDelete(false)
          }}
        />
      )}
    </main>
  )
}

export default ListingDetailPage
