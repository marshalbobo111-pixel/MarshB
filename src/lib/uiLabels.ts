import type { BookingStatus, ListingCurrency, ListingStatus } from '../types'

export const currencyLabels: Record<ListingCurrency, string> = {
  USD: 'US dollars (USD)',
  ZWG: 'Zimbabwe gold (ZWG)',
}

export const listingStatusLabels: Record<ListingStatus, string> = {
  active: 'Active',
  hidden: 'Hidden',
  rented: 'Rented',
}

export const bookingStatusLabels: Record<BookingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
}

export const sortOrderLabels = {
  newest: 'Newest first',
  'price-low': 'Price: low to high',
  'price-high': 'Price: high to low',
} as const
