import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { db } from '../firebase'
import { uploadImage } from '../lib/imageUpload'
import type { Listing, ListingCurrency, PropertyType } from '../types'
import ListingImage from './ListingImage'

type ListingFormProps = {
  listing: Listing | null
}

type SelectedImage = {
  file: File
  preview: string
}

const propertyTypes: PropertyType[] = ['room', 'cottage', 'house', 'flat', 'apartment', 'townhouse']

function ListingForm({ listing }: ListingFormProps) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState(listing?.title ?? '')
  const [description, setDescription] = useState(listing?.description ?? '')
  const [rentAmount, setRentAmount] = useState(listing?.rentAmount.toString() ?? '')
  const [depositAmount, setDepositAmount] = useState(listing?.depositAmount.toString() ?? '')
  const [currency, setCurrency] = useState<ListingCurrency>(listing?.currency ?? 'USD')
  const [propertyType, setPropertyType] = useState<PropertyType>(listing?.propertyType ?? 'house')
  const [bedrooms, setBedrooms] = useState(listing?.bedrooms.toString() ?? '1')
  const [bathrooms, setBathrooms] = useState(listing?.bathrooms.toString() ?? '1')
  const [suburb, setSuburb] = useState(listing?.suburb ?? '')
  const [city, setCity] = useState(listing?.city ?? '')
  const [rules, setRules] = useState(listing?.rules ?? '')
  const [photos, setPhotos] = useState<string[]>(listing?.photos ?? [])
  const [photoThumbs, setPhotoThumbs] = useState<string[]>(
    listing?.photos.map((photo, index) => listing.photoThumbs?.[index] ?? photo) ?? [],
  )
  const [files, setFiles] = useState<SelectedImage[]>([])
  const previewUrls = useRef(new Set<string>())
  const [errorMessage, setErrorMessage] = useState('')
  const [uploadMessage, setUploadMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  function choosePhotos(selected: FileList | null) {
    if (!selected) return
    const newFiles = Array.from(selected)
    if (photos.length + files.length + newFiles.length > 6) {
      setErrorMessage('A listing can have no more than 6 photos.')
      return
    }
    setErrorMessage('')
    const selectedImages = newFiles.map((file) => {
      const preview = URL.createObjectURL(file)
      previewUrls.current.add(preview)
      return { file, preview }
    })
    setFiles((current) => [...current, ...selectedImages])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')

    const rent = Number(rentAmount)
    const deposit = Number(depositAmount || 0)
    if (!title.trim() || !Number.isFinite(rent) || rent <= 0 || !suburb.trim() || !city.trim()) {
      setErrorMessage('Enter a title, valid rent, suburb and city.')
      return
    }
    if (photos.length + files.length < 1) {
      setErrorMessage('Add at least one photo to your listing.')
      return
    }
    if (!user || !profile || profile.role !== 'landlord') {
      setErrorMessage('Only a signed-in landlord can save a listing.')
      return
    }

    setSaving(true)
    try {
      const uploadedPhotos = [...photos]
      const uploadedThumbs = [...photoThumbs]
      for (let index = 0; index < files.length; index += 1) {
        setUploadMessage(`Uploading photo ${index + 1} of ${files.length}...`)
        const uploaded = await uploadImage(files[index].file)
        uploadedPhotos.push(uploaded.full)
        uploadedThumbs.push(uploaded.thumb)
      }

      const listingData = {
        landlordId: user.uid,
        landlordName: profile.fullName,
        landlordPhone: profile.phone,
        landlordVerified: profile.isVerified,
        title: title.trim(),
        description: description.trim(),
        rentAmount: rent,
        depositAmount: deposit,
        currency,
        propertyType,
        bedrooms: Math.max(0, Number(bedrooms) || 0),
        bathrooms: Math.max(0, Number(bathrooms) || 0),
        suburb: suburb.trim(),
        city: city.trim(),
        rules: rules.trim(),
        photos: uploadedPhotos,
        photoThumbs: uploadedThumbs,
        status: listing?.status ?? 'active',
        createdAt: listing?.createdAt ?? serverTimestamp(),
      }

      if (listing) {
        await updateDoc(doc(db, 'listings', listing.id), listingData)
      } else {
        await addDoc(collection(db, 'listings'), listingData)
      }

      navigate('/landlord', { replace: true })
    } catch (error) {
      console.error('Unable to save listing.', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save this listing. Please try again.')
      setSaving(false)
      setUploadMessage('')
    }
  }

  return (
    <section className="mx-auto max-w-3xl rounded-xl bg-white p-5 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold text-green-950">{listing ? 'Edit listing' : 'Create a listing'}</h1>
      <p className="mt-1 text-sm text-gray-600">Share accurate details so renters know what to expect.</p>

      <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
        <label className="text-sm font-medium text-gray-700 sm:col-span-2">
          Listing title *
          <input required value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700 sm:col-span-2">
          Description
          <textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Monthly rent *
          <input type="number" min="1" step="0.01" required value={rentAmount} onChange={(event) => setRentAmount(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Deposit
          <input type="number" min="0" step="0.01" value={depositAmount} onChange={(event) => setDepositAmount(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Currency
          <select value={currency} onChange={(event) => setCurrency(event.target.value as ListingCurrency)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5">
            <option value="USD">USD</option>
            <option value="ZWG">ZWG</option>
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Property type
          <select value={propertyType} onChange={(event) => setPropertyType(event.target.value as PropertyType)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5">
            {propertyTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Bedrooms
          <input type="number" min="0" step="1" value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Bathrooms
          <input type="number" min="0" step="1" value={bathrooms} onChange={(event) => setBathrooms(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Suburb *
          <input required value={suburb} onChange={(event) => setSuburb(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          City *
          <input required value={city} onChange={(event) => setCity(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-gray-700 sm:col-span-2">
          House rules
          <textarea rows={3} value={rules} onChange={(event) => setRules(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>

        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700">
            Photos * (up to 6)
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => choosePhotos(event.target.files)}
              className="mt-2 block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-green-50 file:px-4 file:py-2 file:font-semibold file:text-green-800"
            />
          </label>
          <p className="mt-2 text-xs text-gray-500">Photos are compressed automatically. Old listings get faster once you re-upload their photos.</p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo, index) => (
              <div key={`${photo}-${index}`} className="relative">
                <ListingImage src={photoThumbs[index] || photo} alt={`Listing photo ${index + 1}`} />
                <button type="button" onClick={() => {
                  setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))
                  setPhotoThumbs((current) => current.filter((_, photoIndex) => photoIndex !== index))
                }} className="absolute right-1 top-1 z-10 rounded-full bg-white px-2 py-1 text-xs text-red-700 shadow">Remove</button>
              </div>
            ))}
            {files.map((selected, index) => (
              <div key={selected.preview} className="relative">
                <ListingImage src={selected.preview} alt={`Selected photo ${index + 1}`} />
                <button type="button" onClick={() => {
                  URL.revokeObjectURL(selected.preview)
                  previewUrls.current.delete(selected.preview)
                  setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))
                }} className="absolute right-1 top-1 z-10 rounded-full bg-white px-2 py-1 text-xs text-red-700 shadow">Remove</button>
              </div>
            ))}
          </div>
        </div>

        {errorMessage && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{errorMessage}</p>}
        {uploadMessage && <p role="status" className="text-sm text-green-700 sm:col-span-2">{uploadMessage}</p>}
        <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => navigate('/landlord')} className="rounded-lg border border-gray-300 px-4 py-2.5 font-semibold text-gray-700">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-60">
            {saving ? 'Saving listing...' : 'Save listing'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default ListingForm
