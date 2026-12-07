import type { Timestamp } from 'firebase/firestore'
import type { PropertyType } from './lib/propertyTypes'
export type { PropertyType } from './lib/propertyTypes'

export type UserRole = 'renter' | 'landlord' | 'admin'
export type SignupRole = Exclude<UserRole, 'admin'>

export type UserProfile = {
  fullName: string
  phone: string
  email: string
  role: UserRole
  isVerified: boolean
  createdAt?: Timestamp
}

export type ListingCurrency = 'USD' | 'ZWG'
export type ListingStatus = 'active' | 'rented' | 'hidden'

export type Listing = {
  id: string
  landlordId: string
  landlordName: string
  landlordPhone?: string
  landlordVerified?: boolean
  title: string
  description: string
  rentAmount: number
  depositAmount: number
  currency: ListingCurrency
  propertyType: PropertyType
  bedrooms: number
  bathrooms: number
  suburb: string
  city: string
  streetAddress: string
  landmark?: string
  rules: string
  photos: string[]
  photoMediums?: string[]
  photoThumbs?: string[]
  status: ListingStatus
  createdAt: Timestamp
}

export type ViewingSlot = {
  id: string
  startTime: Timestamp
  endTime: Timestamp
  isBooked: boolean
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export type Booking = {
  id: string
  listingId: string
  listingTitle: string
  slotId: string
  slotStart: Timestamp
  slotEnd: Timestamp
  renterId: string
  renterName: string
  renterPhone: string
  landlordId: string
  status: BookingStatus
  note: string
  createdAt: Timestamp
}

export type Review = {
  id: string
  listingId: string
  bookingId: string
  renterId: string
  renterName: string
  rating: number
  comment: string
  createdAt: Timestamp
}

export type ReportStatus = 'open' | 'resolved'

export type ListingReport = {
  id: string
  listingId: string
  reporterId: string
  reporterName?: string
  reason: string
  status: ReportStatus
  createdAt: Timestamp
  resolvedAt?: Timestamp
  resolvedBy?: string
  resolutionNote?: string
}

export type NotificationType =
  | 'viewing_requested'
  | 'viewing_confirmed'
  | 'viewing_declined'
  | 'viewing_cancelled'
  | 'viewing_completed'
  | 'review_left'
  | 'report'
  | 'other'

export type UserNotification = {
  id: string
  userId: string
  message: string
  link: string
  type?: NotificationType
  isRead: boolean
  createdAt: Timestamp
}

export type SavedListing = {
  id: string
  createdAt: Timestamp
}
