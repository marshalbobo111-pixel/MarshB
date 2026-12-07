import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import LoadingSpinner from './LoadingSpinner'
import { formatDate } from '../lib/format'
import type { Review } from '../types'
import EmptyState from './EmptyState'
import { Icon } from './Icon'

function LandlordReviews({ listingIds, onCountChange }: { listingIds: string[]; onCountChange?: (count: number) => void }) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    onCountChange?.(listingIds.length > 0 ? reviews.length : 0)
  }, [listingIds.length, onCountChange, reviews.length])

  useEffect(() => {
    if (listingIds.length === 0) return
    const listingIdSet = new Set(listingIds)
    return onSnapshot(
      collection(db, 'reviews'),
      (snapshot) => {
        const values = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }) as Review)
          .filter((review) => listingIdSet.has(review.listingId))
          .sort((left, right) => right.createdAt.toMillis() - left.createdAt.toMillis())
        setReviews(values)
        setLoading(false)
      },
      (error) => {
        console.error('Unable to load listing reviews.', error)
        setErrorMessage('Unable to load reviews. Please try again.')
        setLoading(false)
      },
    )
  }, [listingIds])

  if (listingIds.length === 0) return <EmptyState icon="home" title="Add a home first" description="Once renters have viewed your place, their reviews will show up here." />
  if (loading) return <LoadingSpinner label="Loading reviews..." />
  if (errorMessage) return <p role="alert" className="text-sm text-red-700">{errorMessage}</p>
  if (reviews.length === 0) return <EmptyState icon="key" title="No reviews just yet" description="Reviews from renters who have completed a viewing will appear here." />

  return (
    <ul className="space-y-3">
      {reviews.map((review) => (
        <li key={review.id} className="rounded-xl border border-green-100 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold text-gray-900">{review.renterName}</p>
            <span className="flex items-center gap-0.5 text-amber-600" aria-label={`${review.rating} out of 5 stars`}>
              {Array.from({ length: 5 }, (_, index) => (
                <Icon key={index} name="star" size={15} filled={index < review.rating} />
              ))}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-600">{review.comment}</p>
          <p className="mt-2 text-xs text-gray-500">{formatDate(review.createdAt)}</p>
        </li>
      ))}
    </ul>
  )
}

export default LandlordReviews
