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

export function timeGreeting(date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-ZW', {
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Africa/Harare',
  }).format(date))
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function relativeDayLabel(value: DateValue, now = new Date()) {
  const date = asDate(value)
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Harare',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
  const todayParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Harare',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
  const [year, month, day] = dateParts.split('-').map(Number)
  const [todayYear, todayMonth, todayDay] = todayParts.split('-').map(Number)
  const dayDifference = Math.round(
    (Date.UTC(year, month - 1, day) - Date.UTC(todayYear, todayMonth - 1, todayDay)) / 86_400_000,
  )

  if (dayDifference === 0) return `Today at ${formatTime(date)}`
  if (dayDifference === 1) return `Tomorrow at ${formatTime(date)}`
  if (dayDifference > 1) return `In ${dayDifference} days · ${formatDateTime(date)}`
  return formatDateTime(date)
}
