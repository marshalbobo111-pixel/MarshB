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
import { uploadImage, type UploadedImage } from '../lib/imageUpload'
import { normalizeZimPhone } from '../lib/phone'
import { canonicalCity, supportedLocations } from '../lib/locations'
import type { Listing, ListingCurrency, PropertyType } from '../types'
import { getPropertyTypeLabel, propertyTypes } from '../lib/propertyTypes'
import { currencyLabels } from '../lib/uiLabels'
import PageHeader from './PageHeader'
import ListingImage from './ListingImage'

type ListingFormProps = {
  listing: Listing | null
}

type UploadStatus = 'queued' | 'uploading' | 'done' | 'failed'

type SelectedImage = {
  id: string
  file: File
  preview: string
  progress: number
  status: UploadStatus
  uploaded?: UploadedImage
  error?: string
}

type UploadJob = Pick<SelectedImage, 'id' | 'file'>

const MAX_PARALLEL_UPLOADS = 3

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
  const [city, setCity] = useState(() => listing?.city ? canonicalCity(listing.city) ?? listing.city : '')
  const [streetAddress, setStreetAddress] = useState(listing?.streetAddress ?? '')
  const [landmark, setLandmark] = useState(listing?.landmark ?? '')
  const [landlordPhone, setLandlordPhone] = useState(listing?.landlordPhone ?? profile?.phone ?? '')
  const [rules, setRules] = useState(listing?.rules ?? '')
  const [photos, setPhotos] = useState<string[]>(listing?.photos ?? [])
  const [photoMediums, setPhotoMediums] = useState<string[]>(
    listing?.photos.map((photo, index) => listing.photoMediums?.[index] ?? photo) ?? [],
  )
  const [photoThumbs, setPhotoThumbs] = useState<string[]>(
    listing?.photos.map((photo, index) => listing.photoThumbs?.[index] ?? photo) ?? [],
  )
  const [uploads, setUploads] = useState<SelectedImage[]>([])
  const uploadsRef = useRef<SelectedImage[]>([])
  const uploadQueue = useRef<UploadJob[]>([])
  const controllers = useRef(new Map<string, AbortController>())
  const activeUploads = useRef(0)
  const previewUrls = useRef(new Set<string>())
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => () => {
    controllers.current.forEach((controller) => controller.abort())
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  function setUploadItems(items: SelectedImage[]) {
    uploadsRef.current = items
    setUploads(items)
  }

  function updateUpload(id: string, update: (item: SelectedImage) => SelectedImage) {
    const index = uploadsRef.current.findIndex((item) => item.id === id)
    if (index < 0) return
    const next = [...uploadsRef.current]
    next[index] = update(next[index])
    setUploadItems(next)
  }

  function pumpUploadQueue() {
    while (activeUploads.current < MAX_PARALLEL_UPLOADS && uploadQueue.current.length > 0) {
      const job = uploadQueue.current.shift()
      if (!job || !uploadsRef.current.some((item) => item.id === job.id)) continue

      const controller = new AbortController()
      controllers.current.set(job.id, controller)
      activeUploads.current += 1
      updateUpload(job.id, (item) => ({ ...item, status: 'uploading', progress: 0, error: undefined }))

      void uploadImage(job.file, {
        signal: controller.signal,
        onProgress: (progress) => updateUpload(job.id, (item) => ({ ...item, progress })),
      })
        .then((uploaded) => {
          updateUpload(job.id, (item) => ({ ...item, status: 'done', progress: 100, uploaded }))
        })
        .catch((error: unknown) => {
          if (!uploadsRef.current.some((item) => item.id === job.id)) return
          updateUpload(job.id, (item) => ({
            ...item,
            status: 'failed',
            error: error instanceof Error ? error.message : 'This photo did not upload.',
          }))
        })
        .finally(() => {
          controllers.current.delete(job.id)
          activeUploads.current -= 1
          pumpUploadQueue()
        })
    }
  }

  function choosePhotos(selected: FileList | null) {
    if (!selected) return
    const newFiles = Array.from(selected)
    if (photos.length + uploadsRef.current.length + newFiles.length > 6) {
      setErrorMessage('You can add up to 6 photos to one listing.')
      return
    }

    const validFiles = newFiles.filter((file) => file.type.startsWith('image/') && file.size <= 10 * 1024 * 1024)
    if (validFiles.length !== newFiles.length) {
      setErrorMessage('Choose image files that are 10 MB or smaller.')
    } else {
      setErrorMessage('')
    }

    const entries = validFiles.map((file) => {
      const preview = URL.createObjectURL(file)
      previewUrls.current.add(preview)
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        preview,
        progress: 0,
        status: 'queued' as const,
      }
    })
    if (entries.length === 0) return

    setUploadItems([...uploadsRef.current, ...entries])
    uploadQueue.current.push(...entries.map(({ id, file }) => ({ id, file })))
    pumpUploadQueue()
  }

  function retryUpload(item: SelectedImage) {
    if (item.status !== 'failed') return
    updateUpload(item.id, (current) => ({ ...current, status: 'queued', error: undefined, progress: 0 }))
    uploadQueue.current.push({ id: item.id, file: item.file })
    pumpUploadQueue()
  }

  function removeUpload(item: SelectedImage) {
    uploadQueue.current = uploadQueue.current.filter((job) => job.id !== item.id)
    controllers.current.get(item.id)?.abort()
    controllers.current.delete(item.id)
    URL.revokeObjectURL(item.preview)
    previewUrls.current.delete(item.preview)
    setUploadItems(uploadsRef.current.filter((current) => current.id !== item.id))
  }

  function removeExistingPhoto(index: number) {
    setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))
    setPhotoMediums((current) => current.filter((_, photoIndex) => photoIndex !== index))
    setPhotoThumbs((current) => current.filter((_, photoIndex) => photoIndex !== index))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')

    const rent = Number(rentAmount)
    const deposit = Number(depositAmount || 0)
    const normalizedPhone = normalizeZimPhone(landlordPhone)
    if (!title.trim() || !Number.isFinite(rent) || rent <= 0 || !suburb.trim() || !city.trim()) {
      setErrorMessage('Add a title, valid rent, suburb and city to continue.')
      return
    }
    if (!streetAddress.trim()) {
      setErrorMessage('Please enter the address.')
      return
    }
    if (!normalizedPhone) {
      setErrorMessage('Enter a valid phone number, like 0771234567.')
      return
    }
    if (uploads.some((item) => item.status === 'failed')) {
      setErrorMessage('A photo did not upload. Retry it or remove it before saving.')
      return
    }
    if (uploads.some((item) => item.status === 'queued' || item.status === 'uploading')) {
      setErrorMessage('Your photos are still uploading. They will be ready in a moment.')
      return
    }
    if (photos.length + uploads.filter((item) => item.status === 'done').length < 1) {
      setErrorMessage('Add at least one photo to your listing.')
      return
    }
    if (!user || !profile || profile.role !== 'landlord') {
      setErrorMessage('Sign in with a landlord account to save this listing.')
      return
    }

    setSaving(true)
    try {
      const completedUploads = uploads.filter((item) => item.status === 'done' && item.uploaded)
      const uploadedPhotos = completedUploads.flatMap((item) => item.uploaded ? [item.uploaded.full] : [])
      const uploadedMediums = completedUploads.flatMap((item) => item.uploaded ? [item.uploaded.medium] : [])
      const uploadedThumbs = completedUploads.flatMap((item) => item.uploaded ? [item.uploaded.thumb] : [])
      const listingData = {
        landlordId: user.uid,
        landlordName: profile.fullName,
        landlordPhone: normalizedPhone,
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
        city: canonicalCity(city) ?? city.trim(),
        streetAddress: streetAddress.trim(),
        landmark: landmark.trim(),
        rules: rules.trim(),
        photos: [...photos, ...uploadedPhotos],
        photoMediums: [...photoMediums, ...uploadedMediums],
        photoThumbs: [...photoThumbs, ...uploadedThumbs],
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
      setErrorMessage(error instanceof Error ? error.message : 'We could not save this listing. Please try again.')
      setSaving(false)
    }
  }

  const uploadsRunning = uploads.some((item) => item.status === 'queued' || item.status === 'uploading')

  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-green-100 bg-white p-5 shadow-lg shadow-emerald-950/5 sm:p-8">
      <PageHeader
        compact
        icon="home"
        title={listing ? 'Edit your listing' : 'Add a place to let'}
        subtitle="A few clear details help renters decide if it feels right for them."
      />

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
            {(['USD', 'ZWG'] as ListingCurrency[]).map((value) => <option key={value} value={value}>{currencyLabels[value]}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Property type
          <select value={propertyType} onChange={(event) => setPropertyType(event.target.value as PropertyType)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5">
            {propertyTypes.map(({ value }) => <option key={value} value={value}>{getPropertyTypeLabel(value)}</option>)}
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
        <label className="text-sm font-medium text-slate-800">
          Street address *
          <input required value={streetAddress} onChange={(event) => setStreetAddress(event.target.value)} placeholder="e.g. 12 Churchill Avenue" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-slate-800">
          Nearby landmark (optional)
          <input value={landmark} onChange={(event) => setLandmark(event.target.value)} placeholder="e.g. Near Borrowdale Shopping Centre" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-medium text-slate-800">
          Suburb *
          <input required list="listing-suburbs" value={suburb} onChange={(event) => setSuburb(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
          <datalist id="listing-suburbs">{supportedLocations.find((location) => location.city === canonicalCity(city))?.suburbs.map((name) => <option key={name} value={name} />)}</datalist>
        </label>
        <label className="text-sm font-medium text-slate-800">
          City *
          <select required value={canonicalCity(city) ?? '__other__'} onChange={(event) => setCity(event.target.value === '__other__' ? (canonicalCity(city) ? '' : city) : event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5">
            <option value="" disabled>Select a city</option>
            {supportedLocations.map(({ city: cityName }) => <option key={cityName} value={cityName}>{cityName}</option>)}
            <option value="__other__">Other (type your own)</option>
          </select>
          {!canonicalCity(city) && <input required value={city} onChange={(event) => setCity(event.target.value)} placeholder="Enter city" className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2.5" />}
        </label>
        <label className="text-sm font-medium text-gray-700 sm:col-span-2">
          WhatsApp / phone number *
          <input
            type="tel"
            autoComplete="tel"
            required
            value={landlordPhone}
            onChange={(event) => setLandlordPhone(event.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5"
          />
          <span className="mt-1 block text-xs font-normal text-gray-500">Renters will use this to message you on WhatsApp.</span>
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
              onChange={(event) => {
                choosePhotos(event.target.files)
                event.currentTarget.value = ''
              }}
              className="mt-2 block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-green-50 file:px-4 file:py-2 file:font-semibold file:text-green-800"
            />
          </label>
          <p className="mt-2 rounded-xl bg-green-50 p-3 text-sm leading-relaxed text-green-950">
            Tip: photos taken on a phone are big. We shrink them for you, so uploads take a few seconds on a normal connection.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo, index) => (
              <div key={`${photo}-${index}`} className="relative overflow-hidden rounded-xl border border-green-100 bg-white p-2">
                <ListingImage src={photoThumbs[index] || photo} alt={`Listing photo ${index + 1}`} />
                <button type="button" onClick={() => removeExistingPhoto(index)} className="absolute right-3 top-3 rounded-full bg-white px-2 py-1 text-xs font-semibold text-rose-700 shadow">Remove</button>
              </div>
            ))}
            {uploads.map((item, index) => (
              <div key={item.id} className="relative overflow-hidden rounded-xl border border-green-100 bg-white p-2">
                <ListingImage src={item.preview} alt={`New listing photo ${index + 1}`} />
                <button type="button" onClick={() => removeUpload(item)} className="absolute right-3 top-3 rounded-full bg-white px-2 py-1 text-xs font-semibold text-rose-700 shadow">
                  {item.status === 'uploading' ? 'Cancel' : 'Remove'}
                </button>
                <div className="mt-2">
                  {item.status === 'failed' ? (
                    <button type="button" onClick={() => retryUpload(item)} className="text-xs font-semibold text-rose-700 hover:underline">
                      Failed, tap to retry
                    </button>
                  ) : (
                    <>
                      <div role="progressbar" aria-label={`Photo ${index + 1} upload`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progress} className="h-2 overflow-hidden rounded-full bg-green-100">
                        <div className="h-full rounded-full bg-gradient-to-r from-green-600 to-emerald-500 transition-[width] duration-200" style={{ width: `${item.progress}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {item.status === 'done' ? 'Ready' : item.status === 'queued' ? 'Waiting to upload…' : `Uploading ${item.progress}%`}
                      </p>
                    </>
                  )}
                  {item.error && <p className="mt-1 text-xs text-rose-700">{item.error}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {errorMessage && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{errorMessage}</p>}
        <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => navigate('/landlord')} className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold text-slate-800">Cancel</button>
          <button type="submit" disabled={saving || uploadsRunning} className="min-h-11 rounded-xl bg-gradient-to-r from-green-700 to-emerald-600 px-5 font-semibold text-white shadow-sm transition hover:shadow-lg hover:shadow-green-700/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60">
            {uploadsRunning ? 'Uploading photos...' : saving ? 'Saving listing...' : 'Save listing'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default ListingForm
