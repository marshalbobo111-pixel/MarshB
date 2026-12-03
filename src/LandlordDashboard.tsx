import { useEffect, useMemo, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from './AuthContext'
import LandlordBookings from './components/LandlordBookings'
import ListingCard from './components/ListingCard'
import LandlordReviews from './components/LandlordReviews'
import LoadingSpinner from './components/LoadingSpinner'
import { db } from './firebase'
import type { Listing } from './types'

type DashboardTab = 'listings' | 'requests' | 'reviews'

function LandlordDashboard() {
  const { user, profile } = useAuth()
  const [listings, setListings] = useState<Listing[]>([])
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const activeTab: DashboardTab = requestedTab === 'requests' || requestedTab === 'reviews'
    ? requestedTab
    : 'listings'
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const listingIds = useMemo(() => listings.map((listing) => listing.id), [listings])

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
      },
      (error) => {
        console.error('Unable to load your listings.', error)
        setErrorMessage('Unable to load your listings. Please try again.')
        setLoading(false)
      },
    )
  }, [user])

  async function changeStatus(listing: Listing, status: Listing['status']) {
    setErrorMessage('')
    try {
      await updateDoc(doc(db, 'listings', listing.id), { status })
    } catch (error) {
      console.error('Unable to update listing status.', error)
      setErrorMessage('Unable to update this listing. Please try again.')
    }
  }

  async function deleteListing(listing: Listing) {
    if (!window.confirm(`Delete "${listing.title}" and its viewing slots? This cannot be undone.`)) return
    setErrorMessage('')
    try {
      const slots = await getDocs(collection(db, 'listings', listing.id, 'slots'))
      await Promise.all(slots.docs.map((slot) => deleteDoc(slot.ref)))
      await deleteDoc(doc(db, 'listings', listing.id))
    } catch (error) {
      console.error('Unable to delete listing.', error)
      setErrorMessage('Unable to delete this listing. Please try again.')
    }
  }

  const tabs: { id: DashboardTab; label: string }[] = [
    { id: 'listings', label: 'My listings' },
    { id: 'requests', label: 'Viewing requests' },
    { id: 'reviews', label: 'Reviews' },
  ]

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-green-700">Landlord dashboard</p>
          <h1 className="mt-1 text-2xl font-bold text-green-950">Welcome, {profile?.fullName}</h1>
          <p className="mt-1 text-sm text-gray-600">Manage your properties and viewing requests.</p>
        </div>
        <Link to="/landlord/listings/new" className="w-fit rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700">
          Create listing
        </Link>
      </header>

      <div className="mt-7 flex gap-2 overflow-x-auto border-b border-green-100" role="tablist" aria-label="Landlord dashboard">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => selectTab(tab.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold ${
              activeTab === tab.id ? 'border-green-600 text-green-800' : 'border-transparent text-gray-500 hover:text-green-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="mt-6" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {errorMessage && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
        {activeTab === 'listings' && (
          loading ? (
            <LoadingSpinner label="Loading your listings..." className="py-8" />
          ) : listings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-green-200 bg-white p-8 text-center">
              <h2 className="font-semibold text-green-950">Your listings will appear here</h2>
              <p className="mt-2 text-sm text-gray-600">Create your first listing to start receiving viewing requests.</p>
              <Link to="/landlord/listings/new" className="mt-4 inline-block rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700">Create a listing</Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} ownerActions onStatusChange={changeStatus} onDelete={deleteListing} />
              ))}
            </div>
          )
        )}
        {activeTab === 'requests' && <LandlordBookings />}
        {activeTab === 'reviews' && <LandlordReviews listingIds={listingIds} />}
      </section>
    </main>
  )
}

export default LandlordDashboard
