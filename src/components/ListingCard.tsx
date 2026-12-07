import { Link } from 'react-router-dom'
import { formatMoney } from '../lib/format'
import type { Listing } from '../types'
import { Icon } from './Icon'
import ListingImage from './ListingImage'
import StatusBadge from './StatusBadge'
import { displayCity } from '../lib/locations'
import { getPropertyTypeLabel } from '../lib/propertyTypes'

type ListingCardProps = {
  listing: Listing
  isVerified?: boolean
  ownerActions?: boolean
  isSaved?: boolean
  onToggleSaved?: (listing: Listing) => void
  onStatusChange?: (listing: Listing, status: Listing['status']) => void
  onDelete?: (listing: Listing) => void
  animationDelay?: number
}

function ListingCard({
  listing,
  isVerified = false,
  ownerActions = false,
  isSaved = false,
  onToggleSaved,
  onStatusChange,
  onDelete,
  animationDelay = 0,
}: ListingCardProps) {
  return (
    <article style={{ animationDelay: `${animationDelay}ms` }} className="fade-up group relative overflow-hidden rounded-2xl border border-green-100 bg-white shadow-sm shadow-green-950/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/10">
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
            <Link to={`/listings/${listing.id}`} className="font-semibold text-green-950 after:absolute after:inset-0 after:z-[1] after:rounded-2xl after:content-[''] hover:text-green-700 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-green-700">
              {listing.title}
            </Link>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Icon name="map-pin" size={15} />{listing.suburb}, {displayCity(listing.city)}</p>
          </div>
          <StatusBadge status={listing.status} />
        </div>
        <p className="mt-3 text-lg font-bold text-green-900">{formatMoney(listing.rentAmount, listing.currency)}<span className="ml-1 text-sm font-medium text-slate-600">per month</span></p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-medium text-green-950"><Icon name="bed" size={15} />{listing.bedrooms} bedroom{listing.bedrooms === 1 ? '' : 's'}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-950"><Icon name="bath" size={15} />{listing.bathrooms} bathroom{listing.bathrooms === 1 ? '' : 's'}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">{getPropertyTypeLabel(listing.propertyType)}</span>
        </div>

        {ownerActions && (
          <div className="relative z-10 mt-4 flex flex-wrap gap-2 border-t border-green-100 pt-4">
            <Link to={`/landlord/listings/${listing.id}/edit`} className="inline-flex min-h-11 items-center rounded-xl border border-green-200 px-3 text-sm font-semibold text-green-900 hover:bg-green-50">Edit</Link>
            <Link to={`/landlord/listings/${listing.id}/slots`} className="inline-flex min-h-11 items-center rounded-xl border border-green-200 px-3 text-sm font-semibold text-green-900 hover:bg-green-50">Manage slots</Link>
            {listing.status !== 'rented' && (
              <button
                type="button"
                onClick={() => onStatusChange?.(listing, listing.status === 'hidden' ? 'active' : 'hidden')}
                className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {listing.status === 'hidden' ? 'Show' : 'Hide'}
              </button>
            )}
            {listing.status !== 'rented' && (
              <button type="button" onClick={() => onStatusChange?.(listing, 'rented')} className="inline-flex min-h-11 items-center rounded-xl border border-amber-200 px-3 text-sm font-semibold text-amber-900 hover:bg-amber-50">
                Mark rented
              </button>
            )}
            <button type="button" onClick={() => onDelete?.(listing)} className="inline-flex min-h-11 items-center rounded-xl border border-red-200 px-3 text-sm font-semibold text-red-800 hover:bg-red-50">
              Delete
            </button>
          </div>
        )}
        {!ownerActions && onToggleSaved && (
          <button
            type="button"
            aria-pressed={isSaved}
            onClick={() => onToggleSaved(listing)}
            className={`relative z-10 mt-4 inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-semibold ${
              isSaved ? 'border-green-600 bg-green-50 text-green-900' : 'border-slate-200 text-slate-800 hover:bg-slate-50'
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
