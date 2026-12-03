import type { Timestamp } from 'firebase/firestore'
import type { ListingCurrency } from '../types'

type DateValue = Timestamp | Date

function asDate(value: DateValue) {
  return value instanceof Date ? value : value.toDate()
}

export function formatMoney(amount: number, currency: ListingCurrency) {
  return new Intl.NumberFormat('en-ZW', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(value: DateValue) {
  return new Intl.DateTimeFormat('en-ZW', {
    dateStyle: 'medium',
    timeZone: 'Africa/Harare',
  }).format(asDate(value))
}

export function formatTime(value: DateValue) {
  return new Intl.DateTimeFormat('en-ZW', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Africa/Harare',
  }).format(asDate(value))
}

export function formatDateTime(value: DateValue) {
  return `${formatDate(value)} at ${formatTime(value)}`
}
