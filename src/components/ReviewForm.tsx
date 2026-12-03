import { useState, type FormEvent } from 'react'
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { useAuth } from '../AuthContext'
import { db } from '../firebase'
import { createNotification } from '../lib/notify'
import type { Booking } from '../types'

type ReviewFormProps = {
  booking: Booking
  onComplete: (message?: string) => void
}

function ReviewForm({ booking, onComplete }: ReviewFormProps) {
  const { user, profile } = useAuth()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || !profile || profile.role !== 'renter') {
      setErrorMessage('Only the renter on this booking can leave a review.')
      return
    }

    setSaving(true)
    setErrorMessage('')
    try {
      const bookingRef = doc(db, 'bookings', booking.id)
      const reviewRef = doc(db, 'reviews', booking.id)
      await runTransaction(db, async (transaction) => {
        const [bookingSnapshot, reviewSnapshot] = await Promise.all([
          transaction.get(bookingRef),
          transaction.get(reviewRef),
        ])
        if (!bookingSnapshot.exists()) throw new Error('This booking could not be found.')
        const current = bookingSnapshot.data()
        if (current.renterId !== user.uid || current.status !== 'completed') {
          throw new Error('A review is available only after your completed viewing.')
        }
        if (reviewSnapshot.exists()) throw new Error('You have already reviewed this viewing.')
        transaction.set(reviewRef, {
          listingId: current.listingId,
          bookingId: booking.id,
          renterId: user.uid,
          renterName: profile.fullName,
          rating,
          comment: comment.trim(),
          createdAt: serverTimestamp(),
        })
      })
      let statusMessage = 'Review submitted.'
      try {
        await createNotification(
          booking.landlordId,
          `${profile.fullName} left a review for ${booking.listingTitle}.`,
          '/landlord?tab=reviews',
          'review_left',
        )
      } catch (error) {
        console.error('Review was submitted, but landlord notification failed.', error)
        statusMessage = 'Review submitted, but the landlord notification could not be sent.'
      }
      onComplete(statusMessage)
    } catch (error) {
      console.error('Unable to submit review.', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to submit this review.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-lg bg-green-50 p-4">
      <label className="block text-sm font-medium text-gray-700">
        Rating
        <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 sm:w-40">
          {[5, 4, 3, 2, 1].map((score) => <option key={score} value={score}>{score} star{score === 1 ? '' : 's'}</option>)}
        </select>
      </label>
      <label className="mt-3 block text-sm font-medium text-gray-700">
        Comment
        <textarea required maxLength={1000} rows={3} value={comment} onChange={(event) => setComment(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2" />
      </label>
      {errorMessage && <p role="alert" className="mt-3 text-sm text-red-700">{errorMessage}</p>}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={saving} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">{saving ? 'Submitting...' : 'Submit review'}</button>
        <button type="button" onClick={() => onComplete()} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Cancel</button>
      </div>
    </form>
  )
}

export default ReviewForm
