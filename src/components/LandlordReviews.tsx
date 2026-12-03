import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import LoadingSpinner from './LoadingSpinner'
import { formatDate } from '../lib/format'
import type { Review } from '../types'

function LandlordReviews({ listingIds }: { listingIds: string[] }) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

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

  if (listingIds.length === 0) return <p className="rounded-lg bg-green-50 p-5 text-sm text-gray-600">Create a listing to start receiving reviews.</p>
  if (loading) return <LoadingSpinner label="Loading reviews..." />
  if (errorMessage) return <p role="alert" className="text-sm text-red-700">{errorMessage}</p>
  if (reviews.length === 0) return <p className="rounded-lg bg-green-50 p-5 text-sm text-gray-600">No reviews on your listings yet.</p>

  return (
    <ul className="space-y-3">
      {reviews.map((review) => (
        <li key={review.id} className="rounded-xl border border-green-100 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold text-gray-900">{review.renterName}</p>
            <span className="text-sm text-amber-700">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
          </div>
          <p className="mt-1 text-sm text-gray-600">{review.comment}</p>
          <p className="mt-2 text-xs text-gray-500">{formatDate(review.createdAt)}</p>
        </li>
      ))}
    </ul>
  )
}

export default LandlordReviews
