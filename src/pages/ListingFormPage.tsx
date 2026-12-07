import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { useParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'
import ListingForm from '../components/ListingForm'
import PageHeader from '../components/PageHeader'
import { db } from '../firebase'
import type { Listing } from '../types'

function ListingFormPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(Boolean(id))
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!id || !user) return
    let active = true
    getDoc(doc(db, 'listings', id))
      .then((snapshot) => {
        if (!active) return
        if (!snapshot.exists()) {
          setErrorMessage('This listing could not be found.')
          return
        }
        const data = snapshot.data()
        if (data.landlordId !== user.uid) {
          setErrorMessage('You can only edit your own listings.')
          return
        }
        setListing({ id: snapshot.id, ...data } as Listing)
      })
      .catch((error: unknown) => {
        console.error('Unable to load listing for editing.', error)
        if (active) setErrorMessage('Unable to load this listing. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, user])

  if (loading) {
    return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6"><PageHeader icon="home" title="Opening your listing" subtitle="Just a moment while we get it ready." /><div className="grid min-h-[35vh] place-items-center"><LoadingSpinner label="Loading listing..." /></div></main>
  }

  if (errorMessage) {
    return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6"><PageHeader icon="home" title="We couldn’t open this listing" subtitle="Please go back and try again." /><p role="alert" className="rounded-xl bg-white/90 p-8 text-sm text-red-700">{errorMessage}</p></main>
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {!id || listing ? <ListingForm listing={listing} /> : null}
    </main>
  )
}

export default ListingFormPage
