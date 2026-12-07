import { useEffect, useMemo, useState } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import ListingCard from '../components/ListingCard'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import { Icon } from '../components/Icon'
import useSavedListings from '../hooks/useSavedListings'
import { db } from '../firebase'
import type { Listing, ListingCurrency } from '../types'
import { displayCity, displaySuburb, normalizeLocation, supportedLocations } from '../lib/locations'
import { propertyTypes, getPropertyTypeLabel } from '../lib/propertyTypes'
import { currencyLabels, sortOrderLabels } from '../lib/uiLabels'

type SortOrder = 'newest' | 'price-low' | 'price-high'

function BrowsePage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const city = searchParams.get('city') ?? ''
  const suburb = searchParams.get('suburb') ?? ''
  const [minRent, setMinRent] = useState('')
  const [maxRent, setMaxRent] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [propertyType, setPropertyType] = useState('')
  const [currency, setCurrency] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const { savedIds, errorMessage: savedError, toggleSaved } = useSavedListings()

  useEffect(() => {
    let active = true
    async function loadListings() {
      try {
        const snapshot = await getDocs(query(collection(db, 'listings'), where('status', '==', 'active')))
        const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Listing)
        if (!active) return
        setListings(values)
      } catch (error) {
        console.error('Unable to load rental listings.', error)
        if (active) setErrorMessage('We could not load homes right now. Please try again later.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadListings()
    return () => { active = false }
  }, [])

  function updateLocationFilters(nextCity: string, nextSuburb: string) {
    const nextParams = new URLSearchParams(searchParams)
    if (nextCity) nextParams.set('city', nextCity)
    else nextParams.delete('city')
    if (nextSuburb) nextParams.set('suburb', nextSuburb)
    else nextParams.delete('suburb')
    setSearchParams(nextParams, { replace: true })
  }

  const locationListings = useMemo(() => listings.filter((listing) =>
    listing.status === 'active' &&
    (!city || normalizeLocation(listing.city) === normalizeLocation(city)) &&
    (!suburb || normalizeLocation(listing.suburb).includes(normalizeLocation(suburb))),
  ), [city, listings, suburb])

  const visibleListings = useMemo(() => {
    const min = minRent ? Number(minRent) : undefined
    const max = maxRent ? Number(maxRent) : undefined
    const bedroomsCount = bedrooms ? Number(bedrooms) : undefined
    const results = locationListings.filter((listing) =>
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
  }, [bedrooms, currency, locationListings, maxRent, minRent, propertyType, sortOrder])

  const cityCounts = new Map(supportedLocations.map(({ city: cityName }) => [
    normalizeLocation(cityName),
    listings.filter((listing) => listing.status === 'active' && normalizeLocation(listing.city) === normalizeLocation(cityName)).length,
  ]))
  const canSaveListings = !user || profile?.role === 'renter'
  const noLocationMatches = locationListings.length === 0 && Boolean(city || suburb)

  function clearFilters() {
    updateLocationFilters('', '')
    setMinRent('')
    setMaxRent('')
    setBedrooms('')
    setPropertyType('')
    setCurrency('')
  }

  function handleSave(listing: Listing) {
    if (!user) navigate('/login', { state: { from: `/listings/${listing.id}` } })
    else if (profile?.role === 'renter') void toggleSaved(listing.id)
  }

  const emptyTitle = noLocationMatches
    ? suburb && city
      ? `No homes listed in ${displaySuburb(city, suburb)}, ${displayCity(city)} yet.`
      : suburb
        ? `No homes listed in ${suburb.trim()} yet.`
        : `No homes listed in ${displayCity(city)} yet.`
    : 'No homes match your filters.'

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader icon="search" title="Find a place to call home" subtitle="Take a look around, then ask to see a place that feels right." />
      <section className="rounded-xl border border-green-100 bg-white p-4 shadow-sm" aria-label="Filter homes">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-gray-600">City
            <select value={city} onChange={(event) => updateLocationFilters(event.target.value, suburb)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">All cities</option>
              {supportedLocations.map(({ city: cityName }) => <option key={cityName} value={cityName}>{cityName} ({cityCounts.get(normalizeLocation(cityName)) ?? 0})</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Suburb
            <input value={suburb} onChange={(event) => updateLocationFilters(city, event.target.value)} placeholder="Search suburbs" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-gray-600">Minimum rent
            <input type="number" min="0" value={minRent} onChange={(event) => setMinRent(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-gray-600">Maximum rent
            <input type="number" min="0" value={maxRent} onChange={(event) => setMaxRent(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-gray-600">Bedrooms (at least)
            <select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">Any bedrooms</option>{[1, 2, 3, 4, 5].map((number) => <option key={number} value={number}>{number} or more bedrooms</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Property type
            <select value={propertyType} onChange={(event) => setPropertyType(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">Any type</option>{propertyTypes.map(({ value }) => <option key={value} value={value}>{getPropertyTypeLabel(value)}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Currency
            <select value={currency} onChange={(event) => setCurrency(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="">Any currency</option>{(['USD', 'ZWG'] as ListingCurrency[]).map((unit) => <option key={unit} value={unit}>{currencyLabels[unit]}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">Sort by
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="newest">{sortOrderLabels.newest}</option><option value="price-low">{sortOrderLabels['price-low']}</option><option value="price-high">{sortOrderLabels['price-high']}</option>
            </select>
          </label>
        </div>
      </section>
      {(errorMessage || savedError) && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage || savedError}</p>}
      <div className="mt-6"><h2 className="font-semibold text-green-950">{loading ? <LoadingSpinner label="Finding homes..." /> : `${visibleListings.length} ${visibleListings.length === 1 ? 'home' : 'homes'} found`}</h2></div>
      {loading ? (
        <div role="status" aria-label="Loading homes" className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="animate-pulse rounded-xl border border-green-100 bg-white p-3"><div className="aspect-[4/3] rounded-lg bg-gray-200" /><div className="mt-4 h-4 w-2/3 rounded bg-gray-200" /><div className="mt-2 h-3 w-1/2 rounded bg-gray-100" /></div>)}</div>
      ) : visibleListings.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-green-100 bg-white p-8 text-center shadow-sm">
          <Icon name="map-pin" size={28} className="mx-auto text-green-700" />
          <h3 className="mt-3 text-lg font-semibold text-green-950">{emptyTitle}</h3>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={clearFilters} className="min-h-11 rounded-xl bg-green-700 px-4 font-semibold text-white">Clear filters</button>
            <button type="button" onClick={clearFilters} className="min-h-11 rounded-xl border border-green-200 px-4 font-semibold text-green-900">See all homes</button>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibleListings.map((listing, index) => <ListingCard key={listing.id} listing={listing} animationDelay={index * 70} isVerified={listing.landlordVerified === true} isSaved={profile?.role === 'renter' && savedIds.has(listing.id)} onToggleSaved={canSaveListings ? handleSave : undefined} />)}</div>
      )}
    </main>
  )
}

export default BrowsePage
