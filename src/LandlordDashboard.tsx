import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from './AuthContext'
import ConfirmDialog from './components/ConfirmDialog'
import EmptyState from './components/EmptyState'
import { Icon } from './components/Icon'
import LandlordBookings from './components/LandlordBookings'
import LandlordReviews from './components/LandlordReviews'
import ListingCard from './components/ListingCard'
import LoadingSpinner from './components/LoadingSpinner'
import PageHeader from './components/PageHeader'
import StatCard from './components/StatCard'
import Toast from './components/Toast'
import { db } from './firebase'
import { timeGreeting } from './lib/format'
import { normalizeZimPhone } from './lib/phone'
import { canonicalCity } from './lib/locations'
import { listingStatusLabels } from './lib/uiLabels'
import type { Listing } from './types'

type DashboardTab = 'listings' | 'requests' | 'reviews'
type ListingFilter = 'all' | 'active' | 'hidden' | 'rented'

function LandlordDashboard() {
  const { user, profile } = useAuth()
  const [listings, setListings] = useState<Listing[]>([])
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const activeTab: DashboardTab = requestedTab === 'requests' || requestedTab === 'reviews'
    ? requestedTab
    : 'listings'
  const [filter, setFilter] = useState<ListingFilter>('all')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [pendingRequests, setPendingRequests] = useState(0)
  const [upcomingViewings, setUpcomingViewings] = useState(0)
  const [reviewCount, setReviewCount] = useState(0)
  const [hasViewingTimes, setHasViewingTimes] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null)
  const [deleting, setDeleting] = useState(false)
  const listingIds = useMemo(() => listings.map((listing) => listing.id), [listings])

  const updateBookingStats = useCallback((pending: number, upcoming: number) => {
    setPendingRequests(pending)
    setUpcomingViewings(upcoming)
  }, [])
  const updateReviewCount = useCallback((count: number) => setReviewCount(count), [])

  function selectTab(tab: DashboardTab) {
    setSearchParams({ tab }, { replace: true })
  }

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db, 'listings'), where('landlordId', '==', user.uid)),
      (snapshot) => {
        const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Listing)
        values.sort((left, right) => right.createdAt.toMillis() - left.createdAt.toMillis())
        setListings(values)
        setLoading(false)
        const normalizedPhone = profile?.phone ? normalizeZimPhone(profile.phone) : null
        if (normalizedPhone) {
          const missingPhoneDocs = snapshot.docs.filter((item) => !item.data().landlordPhone)
          void Promise.all(missingPhoneDocs.map((item) => updateDoc(item.ref, { landlordPhone: normalizedPhone })))
            .catch((error: unknown) => console.error('Unable to backfill a listing contact number.', error))
        }
        const cityBackfills = snapshot.docs.flatMap((item) => {
          const currentCity = item.data().city
          if (typeof currentCity !== 'string') return []
          const canonical = canonicalCity(currentCity)
          return canonical && currentCity !== canonical ? [updateDoc(item.ref, { city: canonical })] : []
        })
        if (cityBackfills.length) void Promise.all(cityBackfills).catch(() => undefined)
      },
      (error) => {
        console.error('Unable to load your listings.', error)
        setErrorMessage('Unable to load your listings. Please try again.')
        setLoading(false)
      },
    )
  }, [profile?.phone, user])

  useEffect(() => {
    let active = true
    async function checkViewingTimes() {
      if (!listings.length) {
        setHasViewingTimes(false)
        return
      }
      try {
        const checks = await Promise.all(listings.map((listing) =>
          getDocs(query(collection(db, 'listings', listing.id, 'slots'), limit(1))),
        ))
        if (active) setHasViewingTimes(checks.some((snapshot) => !snapshot.empty))
      } catch (error) {
        console.error('Unable to check your viewing times.', error)
        if (active) setHasViewingTimes(false)
      }
    }
    void checkViewingTimes()
    return () => { active = false }
  }, [listings])

  async function changeStatus(listing: Listing, status: Listing['status']) {
    setErrorMessage('')
    try {
      await updateDoc(doc(db, 'listings', listing.id), { status })
    } catch (error) {
      console.error('Unable to update listing status.', error)
      setErrorMessage('Unable to update this listing. Please try again.')
    }
  }

  async function deleteListing(listing: Listing): Promise<boolean> {
    setDeleting(true)
    setErrorMessage('')
    try {
      const slots = await getDocs(collection(db, 'listings', listing.id, 'slots'))
      await Promise.all(slots.docs.map((slot) => deleteDoc(slot.ref)))
      await deleteDoc(doc(db, 'listings', listing.id))
      setDeleteTarget(null)
      return true
    } catch (error) {
      console.error('Unable to delete listing.', error)
      setErrorMessage('Unable to delete this listing. Please try again.')
      return false
    } finally {
      setDeleting(false)
    }
  }

  const tabs: { id: DashboardTab; label: string; icon: 'home' | 'calendar' | 'star'; count: number }[] = [
    { id: 'listings', label: 'My listings', icon: 'home', count: listings.length },
    { id: 'requests', label: 'Viewing requests', icon: 'calendar', count: pendingRequests },
    { id: 'reviews', label: 'Reviews', icon: 'star', count: reviewCount },
  ]
  const activeListings = listings.filter((listing) => listing.status === 'active')
  const listingToEdit = listings[0]
  const normalizedPhone = profile?.phone ? normalizeZimPhone(profile.phone) : null
  const checklist = [
    { label: 'Add a listing', done: listings.length > 0, to: '/landlord/listings/new' },
    { label: 'Add photos', done: listings.some((listing) => listing.photos.length > 0), to: listingToEdit ? `/landlord/listings/${listingToEdit.id}/edit` : '/landlord/listings/new' },
    { label: 'Add the address', done: listings.some((listing) => Boolean(listing.streetAddress?.trim())), to: listingToEdit ? `/landlord/listings/${listingToEdit.id}/edit` : '/landlord/listings/new' },
    { label: 'Add viewing times', done: hasViewingTimes, to: listingToEdit ? `/landlord/listings/${listingToEdit.id}/slots` : '/landlord/listings/new' },
    { label: 'Add your WhatsApp number', done: Boolean(normalizedPhone), to: listingToEdit ? `/landlord/listings/${listingToEdit.id}/edit` : '/landlord/listings/new' },
  ]
  const finishedSetup = checklist.every((item) => item.done)
  const filters: { id: ListingFilter; label: string }[] = [
    { id: 'all', label: 'All listings' },
    { id: 'active', label: listingStatusLabels.active },
    { id: 'hidden', label: listingStatusLabels.hidden },
    { id: 'rented', label: listingStatusLabels.rented },
  ]
  const filteredListings = filter === 'all' ? listings : listings.filter((listing) => listing.status === filter)

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        icon="home"
        title={`${timeGreeting()}, ${profile?.fullName?.split(' ')[0] ?? 'there'}`}
        subtitle="Here’s a clear view of your homes and the people hoping to see them."
        eyebrow="Landlord dashboard"
        action={
          <Link to="/landlord/listings/new" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-green-700 to-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:shadow-lg hover:shadow-green-700/20 active:scale-[0.98]">
            <Icon name="plus" size={18} /> Add a listing
          </Link>
        }
      />

      <section className="mt-6 rounded-2xl border border-green-100 bg-white/95 p-5 shadow-sm sm:p-6" aria-labelledby="whats-next-title">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Icon name={finishedSetup ? 'message' : 'sparkles'} /></span>
          <div>
            <h2 id="whats-next-title" className="text-xl font-bold tracking-tight text-green-950">What’s next</h2>
            <p className="mt-0.5 text-sm text-slate-600">{finishedSetup ? `${pendingRequests} requests waiting for a reply` : 'A few details help renters feel ready to book a viewing.'}</p>
          </div>
        </div>
        {finishedSetup ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-green-50 p-4">
            <p className="text-base leading-relaxed text-green-950">{pendingRequests === 0 ? 'You’re all set. New requests will appear here when renters get in touch.' : `You’re all set, with ${pendingRequests} request${pendingRequests === 1 ? '' : 's'} waiting for a reply.`}</p>
            <Link to="/landlord?tab=requests" className="inline-flex min-h-11 items-center rounded-xl bg-green-700 px-4 font-semibold text-white">Review requests</Link>
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {checklist.map((item) => (
                <Link key={item.label} to={item.to} className="flex min-h-11 items-center gap-3 rounded-xl border border-green-100 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:border-green-300 hover:bg-green-50">
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${item.done ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                    <Icon name={item.done ? 'check' : 'plus'} size={15} />
                  </span>
                  <span className={item.done ? 'text-slate-600' : 'text-green-950'}>{item.label}</span>
                </Link>
              ))}
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-green-50" aria-label={`${checklist.filter((item) => item.done).length} of 5 setup steps complete`}>
              <div className="h-full rounded-full bg-gradient-to-r from-green-600 to-teal-500 transition-[width] duration-500" style={{ width: `${checklist.filter((item) => item.done).length / checklist.length * 100}%` }} />
            </div>
          </>
        )}
      </section>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Active listings" value={activeListings.length} icon="home" active={activeTab === 'listings' && filter === 'active'} onClick={() => { setFilter('active'); selectTab('listings') }} />
        <StatCard label="Pending requests" value={pendingRequests} icon="message" active={activeTab === 'requests'} onClick={() => selectTab('requests')} />
        <StatCard label="Upcoming viewings" value={upcomingViewings} icon="calendar" active={activeTab === 'requests'} onClick={() => selectTab('requests')} />
      </div>

      <div className="relative mt-7 grid grid-cols-3 border-b border-green-100" role="tablist" aria-label="Landlord dashboard">
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-0.5 w-1/3 bg-green-600 transition-transform duration-300"
          style={{ transform: `translateX(${Math.max(0, tabs.findIndex((tab) => tab.id === activeTab)) * 100}%)` }}
        />
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => selectTab(tab.id)}
            className={`inline-flex min-h-12 w-full items-center justify-center gap-1 px-1 text-xs font-semibold transition-colors sm:gap-2 sm:px-2 sm:text-sm ${
              activeTab === tab.id ? 'text-green-900' : 'text-slate-600 hover:text-green-800'
            }`}
          >
            <Icon name={tab.icon} size={17} />{tab.label}
            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-800">{tab.count}</span>
          </button>
        ))}
      </div>

      {errorMessage && <Toast key={errorMessage} message={errorMessage} type="error" onDismiss={() => setErrorMessage('')} />}
      <div role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="mt-5">
        {activeTab === 'listings' && (
          loading ? (
            <LoadingSpinner label="Loading your listings…" className="py-8" />
          ) : listings.length === 0 ? (
            <EmptyState
              icon="home"
              title="Your first listing starts here"
              description="Add a few details and photos so renters can find your place and ask for a viewing."
              actionLabel="Add a listing"
              to="/landlord/listings/new"
            />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter listings">
                {filters.map((item) => (
                  <button key={item.id} type="button" onClick={() => setFilter(item.id)} aria-pressed={filter === item.id} className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${filter === item.id ? 'border-green-700 bg-green-700 text-white' : 'border-green-200 bg-white text-slate-700 hover:bg-green-50'}`}>
                    {item.label} <span className="ml-1 opacity-80">({item.id === 'all' ? listings.length : listings.filter((listing) => listing.status === item.id).length})</span>
                  </button>
                ))}
              </div>
              {filteredListings.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredListings.map((listing, index) => (
                    <ListingCard key={listing.id} listing={listing} animationDelay={index * 70} ownerActions onStatusChange={changeStatus} onDelete={setDeleteTarget} />
                  ))}
                </div>
              ) : (
                <EmptyState icon="home" title={`No ${filter === 'all' ? 'matching' : filter.toLowerCase()} listings`} description="Try another filter, or add a new home when you’re ready." actionLabel="Add a listing" to="/landlord/listings/new" />
              )}
            </>
          )
        )}
        <div hidden={activeTab !== 'requests'}>
          <LandlordBookings listings={listings} onStatsChange={updateBookingStats} />
        </div>
        <div hidden={activeTab !== 'reviews'}>
          <LandlordReviews listingIds={listingIds} onCountChange={updateReviewCount} />
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete “${deleteTarget.title}”?`}
          description="This will also remove its viewing times. This action can’t be undone."
          confirmLabel="Delete listing"
          destructive
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void deleteListing(deleteTarget)}
        />
      )}
    </main>
  )
}

export default LandlordDashboard
