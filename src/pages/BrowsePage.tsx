import { useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import ListingCard from '../components/ListingCard'
import LoadingSpinner from '../components/LoadingSpinner'
import useSavedListings from '../hooks/useSavedListings'
import { db } from '../firebase'
import type { Listing, ListingCurrency, PropertyType } from '../types'

type SortOrder = 'newest' | 'price-low' | 'price-high'

function BrowsePage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [city, setCity] = useState('')
  const [suburb, setSuburb] = useState('')
  const [minRent, setMinRent] = useState('')
  const [maxRent, setMaxRent] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [propertyType, setPropertyType] = useState('')
  const [currency, setCurrency] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const [pagination, setPagination] = useState({ filterKey: '', count: 12 })
  const { savedIds, errorMessage: savedError, toggleSaved } = useSavedListings()

  useEffect(() => onSnapshot(
    collection(db, 'listings'),
    (snapshot) => {
      setListings(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Listing))
      setLoading(false)
    },
    (error) => {
      console.error('Unable to load rental listings.', error)
      setErrorMessage('We could not load homes right now. Please try again later.')
      setLoading(false)
    },
  ), [])

  const visibleListings = useMemo(() => {
    const min = minRent ? Number(minRent) : undefined
    const max = maxRent ? Number(maxRent) : undefined
    const bedroomsCount = bedrooms ? Number(bedrooms) : undefined
    const searchSuburb = suburb.trim().toLowerCase()
    const results = listings.filter((listing) =>
      listing.status === 'active' &&
      (!city || listing.city.toLowerCase() === city.toLowerCase()) &&
      (!searchSuburb || listing.suburb.toLowerCase().includes(searchSuburb)) &&
      (min === undefined || listing.rentAmount >= min) &&
      (max === undefined || listing.rentAmount <= max) &&
      (bedroomsCount === undefined || listing.bedrooms >= bedroomsCount) &&
      (!propertyType || listing.propertyType === propertyType) &&
      (!currency || listing.currency === currency),
    )

    return results.sort((left, right) => {
      if (sortOrder === 'price-low') return left.rentAmount - right.rentAmount
      if (sortOrder === 'price-high') return right.rentAmount - left.rentAmount
      return right.createdAt.toMillis() - left.createdAt.toMillis()
    })
  }, [bedrooms, city, currency, listings, maxRent, minRent, propertyType, sortOrder, suburb])

  const cities = Array.from(new Set(listings.map((listing) => listing.city))).sort()
  const filterKey = JSON.stringify([bedrooms, city, currency, maxRent, minRent, propertyType, sortOrder, suburb])
  const visibleCount = pagination.filterKey === filterKey ? pagination.count : 12
  const shownListings = visibleListings.slice(0, visibleCount)
  const canSaveListings = !user || profile?.role === 'renter'

  function handleSave(listing: Listing) {
    if (!user) {
      navigate('/login', { state: { from: `/listings/${listing.id}` } })
    } else if (profile?.role === 'renter') {
      void toggleSaved(listing.id)
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="text-sm font-semibold text-green-700">Rent a place that feels like home</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-green-950">Find your next home</h1>
        <p className="mt-2 text-sm text-gray-600">Browse rentals and request a viewing directly from the listing.</p>
      </header>

      <section className="rounded-xl border border-green-100 bg-white p-4 shadow-sm" aria-label="Filter homes">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-gray-600">City
            <select value={city} onChange={(event) => setCity(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">All cities</option>
              {cities.map((cityName) => <option key={cityName}>{cityName}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Suburb
            <input value={suburb} onChange={(event) => setSuburb(event.target.value)} placeholder="Search suburbs" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-gray-600">Minimum rent
            <input type="number" min="0" value={minRent} onChange={(event) => setMinRent(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-gray-600">Maximum rent
            <input type="number" min="0" value={maxRent} onChange={(event) => setMaxRent(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-gray-600">Bedrooms (at least)
            <select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">Any</option>
              {[1, 2, 3, 4, 5].map((number) => <option key={number} value={number}>{number}+</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Property type
            <select value={propertyType} onChange={(event) => setPropertyType(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">Any type</option>
              {(['room', 'cottage', 'house', 'flat', 'apartment', 'townhouse'] as PropertyType[]).map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Currency
            <select value={currency} onChange={(event) => setCurrency(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">Any currency</option>
              {(['USD', 'ZWG'] as ListingCurrency[]).map((unit) => <option key={unit}>{unit}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Sort by
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="newest">Newest</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
      </section>

      {(errorMessage || savedError) && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage || savedError}</p>}
      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-semibold text-green-950">{loading ? <LoadingSpinner label="Finding homes..." /> : `${visibleListings.length} homes found`}</h2>
      </div>
      {loading ? (
        <div role="status" aria-label="Loading homes" className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="animate-pulse overflow-hidden rounded-xl border border-green-100 bg-white p-3">
              <div className="aspect-[4/3] rounded-lg bg-gray-200" />
              <div className="mt-4 h-4 w-2/3 rounded bg-gray-200" />
              <div className="mt-2 h-3 w-1/2 rounded bg-gray-100" />
              <div className="mt-4 h-4 w-1/3 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      ) : visibleListings.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-green-200 bg-white p-8 text-center text-sm text-gray-600">No homes match those filters yet. Try widening your search.</p>
      ) : (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shownListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isVerified={listing.landlordVerified === true}
                isSaved={profile?.role === 'renter' && savedIds.has(listing.id)}
                onToggleSaved={canSaveListings ? handleSave : undefined}
              />
            ))}
          </div>
          {shownListings.length < visibleListings.length && (
            <button type="button" onClick={() => setPagination({ filterKey, count: visibleCount + 12 })} className="mx-auto mt-8 block rounded-lg border border-green-200 bg-white px-5 py-3 text-sm font-semibold text-green-800 hover:bg-green-50">
              Load more
            </button>
          )}
        </>
      )}
    </main>
  )
}

export default BrowsePage
