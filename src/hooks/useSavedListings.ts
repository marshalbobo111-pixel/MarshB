import { useEffect, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'
import { useAuth } from '../AuthContext'
import { db } from '../firebase'

function useSavedListings() {
  const { user } = useAuth()
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      collection(db, 'users', user.uid, 'saved'),
      (snapshot) => {
        setSavedIds(new Set(snapshot.docs.map((saved) => saved.id)))
        setLoadedUserId(user.uid)
        setLoading(false)
      },
      (error) => {
        console.error('Unable to load saved listings.', error)
        setErrorMessage('Unable to load your saved listings.')
        setSavedIds(new Set())
        setLoadedUserId(user.uid)
        setLoading(false)
      },
    )
  }, [user])

  async function toggleSaved(listingId: string) {
    if (!user) {
      setErrorMessage('Log in as a renter to save listings.')
      return
    }
    setErrorMessage('')
    try {
      const savedRef = doc(db, 'users', user.uid, 'saved', listingId)
      if (savedIds.has(listingId)) {
        await deleteDoc(savedRef)
      } else {
        await setDoc(savedRef, { createdAt: serverTimestamp() })
      }
    } catch (error) {
      console.error('Unable to update saved listing.', error)
      setErrorMessage('Unable to update saved listings. Please try again.')
    }
  }

  const currentSavedIds = user?.uid === loadedUserId ? savedIds : new Set<string>()
  return {
    savedIds: currentSavedIds,
    loading: Boolean(user) && (loading || loadedUserId !== user?.uid),
    errorMessage,
    toggleSaved,
  }
}

export default useSavedListings
