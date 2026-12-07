import type { BookingStatus, ListingStatus } from '../types'
import { bookingStatusLabels, listingStatusLabels } from '../lib/uiLabels'

type StatusBadgeValue = BookingStatus | ListingStatus | 'free' | 'booked' | 'open' | 'resolved' | 'verified' | 'unverified'

const badgeStyles: Record<StatusBadgeValue, string> = {
  pending: 'bg-amber-100 text-amber-900 ring-amber-200',
  confirmed: 'bg-green-100 text-green-900 ring-green-200',
  cancelled: 'bg-rose-100 text-rose-900 ring-rose-200',
  completed: 'bg-sky-100 text-sky-900 ring-sky-200',
  active: 'bg-green-100 text-green-900 ring-green-200',
  hidden: 'bg-slate-100 text-slate-700 ring-slate-200',
  rented: 'bg-indigo-100 text-indigo-900 ring-indigo-200',
  free: 'bg-green-100 text-green-900 ring-green-200',
  booked: 'bg-amber-100 text-amber-900 ring-amber-200',
  open: 'bg-amber-100 text-amber-900 ring-amber-200',
  resolved: 'bg-sky-100 text-sky-900 ring-sky-200',
  verified: 'bg-green-100 text-green-900 ring-green-200',
  unverified: 'bg-slate-100 text-slate-700 ring-slate-200',
}

const badgeIcons: Record<StatusBadgeValue, string> = {
  pending: 'M12 7v5l3 2',
  confirmed: 'm5 12 4 4L19 6',
  cancelled: 'M7 7l10 10M17 7 7 17',
  completed: 'm5 12 4 4L19 6',
  active: 'm5 12 4 4L19 6',
  hidden: 'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.7 10.7 0 0 1 12 5c5 0 8.5 5 8.5 5a14 14 0 0 1-3.1 3.5M6.2 6.2C3.9 7.7 2.5 10 2.5 10s3.5 5 9.5 5',
  rented: 'M8 5h8l5 7-5 7H8l-5-7 5-7Z',
  free: 'M5 12h14',
  booked: 'M7 11V8a5 5 0 0 1 10 0v3m-12 0h14v10H5z',
  open: 'M12 7v5l3 2',
  resolved: 'm5 12 4 4L19 6',
  verified: 'm5 12 4 4L19 6',
  unverified: 'M12 8v4m0 4h.01',
}

function StatusBadge({ status, label }: { status: StatusBadgeValue; label?: string }) {
  const statusLabel = status === 'pending' || status === 'confirmed' || status === 'cancelled' || status === 'completed'
    ? bookingStatusLabels[status]
    : status === 'active' || status === 'hidden' || status === 'rented'
      ? listingStatusLabels[status]
      : status.charAt(0).toUpperCase() + status.slice(1)
  const text = label ?? statusLabel
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badgeStyles[status]} ${status === 'pending' ? 'motion-safe:animate-pulse' : ''}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
        <path d={badgeIcons[status]} />
      </svg>
      {text}
    </span>
  )
}

export default StatusBadge
