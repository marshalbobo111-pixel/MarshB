import { Link } from 'react-router-dom'
import { formatMoney } from '../lib/format'
import type { Listing } from '../types'
import ListingImage from './ListingImage'

type ListingCardProps = {
  listing: Listing
  isVerified?: boolean
  ownerActions?: boolean
  isSaved?: boolean
  onToggleSaved?: (listing: Listing) => void
  onStatusChange?: (listing: Listing, status: Listing['status']) => void
  onDelete?: (listing: Listing) => void
}

function ListingCard({
  listing,
  isVerified = false,
  ownerActions = false,
  isSaved = false,
  onToggleSaved,
  onStatusChange,
  onDelete,
}: ListingCardProps) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-white/80 bg-white/80 shadow-md shadow-green-950/5 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link to={`/listings/${listing.id}`} className="block overflow-hidden">
        <div className="relative overflow-hidden">
          <ListingImage src={listing.photoThumbs?.[0] ?? listing.photos[0]} alt={listing.title} className="transition-transform duration-300 group-hover:scale-105" />
          {isVerified && (
            <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-green-800 shadow">
              Verified landlord
            </span>
          )}
        </div>
      </Link>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link to={`/listings/${listing.id}`} className="font-semibold text-green-950 hover:text-green-700">
              {listing.title}
            </Link>
            <p className="mt-1 text-sm text-gray-600">{listing.suburb}, {listing.city}</p>
          </div>
          <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium capitalize text-green-800">{listing.status}</span>
        </div>
        <p className="mt-3 font-semibold text-green-800">{formatMoney(listing.rentAmount, listing.currency)}<span className="ml-1 text-xs font-normal text-gray-500">/ month</span></p>
        <p className="mt-1 text-xs text-gray-500">{listing.bedrooms} bedroom{listing.bedrooms === 1 ? '' : 's'} · <span className="capitalize">{listing.propertyType}</span></p>

        {ownerActions && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
            <Link to={`/landlord/listings/${listing.id}/edit`} className="rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-50">Edit</Link>
            <Link to={`/landlord/listings/${listing.id}/slots`} className="rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-50">Manage slots</Link>
            {listing.status !== 'rented' && (
              <button
                type="button"
                onClick={() => onStatusChange?.(listing, listing.status === 'hidden' ? 'active' : 'hidden')}
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                {listing.status === 'hidden' ? 'Show' : 'Hide'}
              </button>
            )}
            {listing.status !== 'rented' && (
              <button type="button" onClick={() => onStatusChange?.(listing, 'rented')} className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50">
                Mark rented
              </button>
            )}
            <button type="button" onClick={() => onDelete?.(listing)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">
              Delete
            </button>
          </div>
        )}
        {!ownerActions && onToggleSaved && (
          <button
            type="button"
            aria-pressed={isSaved}
            onClick={() => onToggleSaved(listing)}
            className={`mt-4 rounded-lg border px-3 py-2 text-sm font-semibold ${
              isSaved ? 'border-green-600 bg-green-50 text-green-800' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {isSaved ? '♥ Saved' : '♡ Save listing'}
          </button>
        )}
      </div>
    </article>
  )
}

export default ListingCard
