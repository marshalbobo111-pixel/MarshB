import { useEffect, useState } from 'react'
import {
  collection,
  deleteField,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { db } from '../firebase'
import { formatDateTime, formatMoney } from '../lib/format'
import type { Listing, ListingReport, UserProfile } from '../types'
import ListingImage from '../components/ListingImage'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import { displayCity } from '../lib/locations'
import { getPropertyTypeLabel } from '../lib/propertyTypes'

type AdminTab = 'landlords' | 'reports' | 'listings'
type LandlordRow = UserProfile & { id: string }

function AdminDashboardPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const activeTab: AdminTab = requestedTab === 'reports' || requestedTab === 'listings'
    ? requestedTab
    : 'landlords'
  const [landlords, setLandlords] = useState<LandlordRow[]>([])
  const [reports, setReports] = useState<ListingReport[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [busyId, setBusyId] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null)
  const [resolvingReport, setResolvingReport] = useState<ListingReport | null>(null)
  const [resolutionNote, setResolutionNote] = useState('')
  const [resolutionMode, setResolutionMode] = useState<'resolve' | 'hide'>('resolve')

  function selectTab(tab: AdminTab) {
    setSearchParams({ tab }, { replace: true })
  }

  useEffect(() => onSnapshot(
    query(collection(db, 'users'), where('role', '==', 'landlord')),
    (snapshot) => {
      setLandlords(snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
        isVerified: item.data().isVerified === true,
      }) as LandlordRow))
      setLoading(false)
    },
    (error) => {
      console.error('Unable to load landlords.', error)
      setErrorMessage('Unable to load landlord accounts. Please try again.')
      setLoading(false)
    },
  ), [])

  useEffect(() => onSnapshot(
    collection(db, 'reports'),
    (snapshot) => {
      const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as ListingReport)
      values.sort((left, right) => right.createdAt.toMillis() - left.createdAt.toMillis())
      setReports(values)
    },
    (error) => {
      console.error('Unable to load reports.', error)
      setErrorMessage('Unable to load reports. Please try again.')
    },
  ), [])

  useEffect(() => onSnapshot(
    collection(db, 'listings'),
    (snapshot) => {
      const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Listing)
      values.sort((left, right) => right.createdAt.toMillis() - left.createdAt.toMillis())
      setListings(values)
    },
    (error) => {
      console.error('Unable to load listings.', error)
      setErrorMessage('Unable to load listings. Please try again.')
    },
  ), [])

  async function toggleVerification(landlord: LandlordRow) {
    setBusyId(landlord.id)
    setErrorMessage('')
    const nextValue = !landlord.isVerified
    try {
      const matchingListings = await getDocs(
        query(collection(db, 'listings'), where('landlordId', '==', landlord.id)),
      )
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', landlord.id), { isVerified: nextValue })
      matchingListings.docs.forEach((listing) => {
        batch.update(listing.ref, { landlordVerified: nextValue })
      })
      await batch.commit()
    } catch (error) {
      console.error('Unable to update landlord verification.', error)
      setErrorMessage('Unable to update verification. Please try again.')
    } finally {
      setBusyId('')
    }
  }

  function openResolution(report: ListingReport, mode: 'resolve' | 'hide') {
    setResolvingReport(report)
    setResolutionMode(mode)
    setResolutionNote('')
  }

  async function resolveReport() {
    if (!resolvingReport || !user) return
    const report = resolvingReport
    setBusyId(report.id)
    setErrorMessage('')
    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'reports', report.id), {
        status: 'resolved',
        resolvedAt: serverTimestamp(),
        resolvedBy: user.uid,
        resolutionNote: resolutionNote.trim(),
      })
      if (resolutionMode === 'hide') {
        batch.update(doc(db, 'listings', report.listingId), { status: 'hidden' })
      }
      await batch.commit()
      setResolvingReport(null)
      setResolutionNote('')
    } catch (error) {
      console.error('Unable to resolve report.', error)
      setErrorMessage('Unable to resolve this report. Please try again.')
    } finally {
      setBusyId('')
    }
  }

  async function hideListing(listing: Listing) {
    setBusyId(listing.id)
    setErrorMessage('')
    try {
      await updateDoc(doc(db, 'listings', listing.id), {
        status: listing.status === 'hidden' ? 'active' : 'hidden',
      })
    } catch (error) {
      console.error('Unable to change listing visibility.', error)
      setErrorMessage('Unable to update listing visibility.')
    } finally {
      setBusyId('')
    }
  }

  async function deleteListing(listing: Listing) {
    setBusyId(listing.id)
    setErrorMessage('')
    try {
      const slots = await getDocs(collection(db, 'listings', listing.id, 'slots'))
      await Promise.all(slots.docs.map((slot) => deleteDoc(slot.ref)))
      await deleteDoc(doc(db, 'listings', listing.id))
      return true
    } catch (error) {
      console.error('Unable to delete listing.', error)
      setErrorMessage('Unable to delete this listing.')
      return false
    } finally {
      setBusyId('')
    }
  }

  async function reopenReport(report: ListingReport) {
    setBusyId(report.id)
    setErrorMessage('')
    try {
      await updateDoc(doc(db, 'reports', report.id), {
        status: 'open',
        resolvedAt: deleteField(),
        resolvedBy: deleteField(),
        resolutionNote: deleteField(),
      })
    } catch (error) {
      console.error('Unable to reopen report.', error)
      setErrorMessage('Unable to reopen this report. Please try again.')
    } finally {
      setBusyId('')
    }
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'landlords', label: 'Landlords' },
    { id: 'reports', label: 'Reports' },
    { id: 'listings', label: 'Listings' },
  ]

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        icon="shield"
        title="Admin dashboard"
        subtitle="Review landlord accounts, reports and listings."
        eyebrow="Platform management"
      />
      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-green-100" role="tablist" aria-label="Admin dashboard">
        {tabs.map((tab) => (
          <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => selectTab(tab.id)} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold ${activeTab === tab.id ? 'border-green-600 text-green-800' : 'border-transparent text-gray-500'}`}>
            {tab.label}
          </button>
        ))}
      </div>
      {errorMessage && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
      {loading ? (
        <LoadingSpinner label="Loading admin data..." className="py-8" />
      ) : (
        <section className="mt-5">
          {activeTab === 'landlords' && (
            landlords.length === 0 ? <EmptyState icon="home" title="No landlord accounts yet" description="Landlord accounts will appear here when someone signs up to let a home." /> : (
              <ul className="space-y-3">
                {landlords.map((landlord) => (
                  <li key={landlord.id} className="flex flex-col gap-3 rounded-xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-green-950">{landlord.fullName}</p>
                      <p className="text-sm text-gray-600">{landlord.email} · {landlord.phone}</p>
                      <span className="mt-2 inline-block"><StatusBadge status={landlord.isVerified ? 'verified' : 'unverified'} /></span>
                    </div>
                    <button type="button" disabled={busyId === landlord.id} onClick={() => toggleVerification(landlord)} className="rounded-lg border border-green-200 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50 disabled:opacity-50">
                      {landlord.isVerified ? 'Unverify' : 'Verify'}
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}

          {activeTab === 'reports' && (
            <div className="space-y-6">
              <section>
                <h2 className="font-semibold text-green-950">Open reports ({reports.filter((report) => report.status === 'open').length})</h2>
                {reports.filter((report) => report.status === 'open').length === 0 ? (
                  <div className="mt-3"><EmptyState icon="key" title="No open reports" description="There’s nothing waiting for review right now." /></div>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {reports.filter((report) => report.status === 'open').map((report) => (
                      <li key={report.id} className="rounded-xl bg-white p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <Link to={`/listings/${report.listingId}`} className="font-semibold text-green-800 hover:underline">Open reported listing</Link>
                            <span className="ml-2 inline-flex"><StatusBadge status="open" /></span>
                            <p className="mt-1 text-sm text-gray-700">{report.reason}</p>
                            <p className="mt-1 text-xs text-gray-500">Reported by {report.reporterName || 'A user'} · {formatDateTime(report.createdAt)}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => openResolution(report, 'resolve')} className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white">Resolve</button>
                            <button type="button" onClick={() => openResolution(report, 'hide')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Hide listing and resolve</button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <details className="rounded-xl border border-green-100 bg-white p-4">
                <summary className="cursor-pointer font-semibold text-green-950">
                  Resolved reports ({reports.filter((report) => report.status === 'resolved').length})
                </summary>
                {reports.filter((report) => report.status === 'resolved').length === 0 ? (
                  <p className="mt-3 text-sm text-gray-600">No reports have been resolved yet.</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {reports.filter((report) => report.status === 'resolved').map((report) => (
                      <li key={report.id} className="rounded-lg border border-gray-100 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <Link to={`/listings/${report.listingId}`} className="font-semibold text-green-800 hover:underline">Open reported listing</Link>
                            <span className="ml-2 inline-flex"><StatusBadge status="resolved" /></span>
                            <p className="mt-1 text-sm text-gray-700">{report.reason}</p>
                            <p className="mt-1 text-xs text-gray-500">Reported by {report.reporterName || 'A user'} · {formatDateTime(report.createdAt)}</p>
                            <p className="mt-2 text-sm text-gray-600">Resolution: {report.resolutionNote || 'No note added.'}</p>
                            {report.resolvedAt && <p className="mt-1 text-xs text-gray-500">Resolved {formatDateTime(report.resolvedAt)}</p>}
                          </div>
                          <button type="button" disabled={busyId === report.id} onClick={() => reopenReport(report)} className="rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-800 disabled:opacity-50">Reopen</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            </div>
          )}

          {activeTab === 'listings' && (
            listings.length === 0 ? <EmptyState icon="home" title="No listings yet" description="Listings from landlords will show up here." /> : (
              <ul className="space-y-3">
                {listings.map((listing) => (
                  <li key={listing.id} className="flex flex-col gap-3 rounded-xl bg-white p-4 sm:flex-row sm:items-center">
                    <Link to={`/listings/${listing.id}`} aria-label={`View ${listing.title}`} className="block shrink-0">
                      <ListingImage src={listing.photoThumbs?.[0] ?? listing.photos[0]} alt={listing.title} className="w-32 rounded-lg" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/listings/${listing.id}`} className="font-semibold text-green-800 hover:underline">{listing.title}</Link>
                      <p className="text-sm text-gray-600">{listing.suburb}, {displayCity(listing.city)} · {listing.landlordName}</p>
                      <p className="mt-1 text-sm text-slate-600">{getPropertyTypeLabel(listing.propertyType)}</p>
                      <p className="mt-1 text-sm text-gray-700">{formatMoney(listing.rentAmount, listing.currency)}</p>
                      <span className="mt-2 inline-block"><StatusBadge status={listing.status} /></span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" disabled={busyId === listing.id} onClick={() => hideListing(listing)} className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50">
                        {listing.status === 'hidden' ? 'Show' : 'Hide'}
                      </button>
                      <button type="button" disabled={busyId === listing.id} onClick={() => setDeleteTarget(listing)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}
        </section>
      )}
      {resolvingReport && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-gray-950/50 p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="resolve-report-title"
            onSubmit={(event) => {
              event.preventDefault()
              void resolveReport()
            }}
            className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl sm:p-6"
          >
            <h2 id="resolve-report-title" className="text-xl font-bold text-green-950">
              {resolutionMode === 'hide' ? 'Hide listing and resolve report?' : 'Resolve report?'}
            </h2>
            <p className="mt-2 text-sm text-gray-600">Add an optional note describing how this report was handled.</p>
            <label className="mt-4 block text-sm font-medium text-gray-700">
              Resolution note (optional)
              <textarea rows={4} maxLength={1000} value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
            </label>
            {errorMessage && <p role="alert" className="mt-3 text-sm text-red-700">{errorMessage}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setResolvingReport(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Cancel</button>
              <button type="submit" disabled={busyId === resolvingReport.id} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busyId === resolvingReport.id ? 'Saving...' : 'Confirm'}</button>
            </div>
          </form>
        </div>
      )}
      {deleteTarget && (
        <ConfirmDialog
          title={`Delete “${deleteTarget.title}”?`}
          description="This will also remove its viewing times. This action can’t be undone."
          cancelLabel="Keep listing"
          confirmLabel="Delete listing"
          destructive
          busy={busyId === deleteTarget.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            if (await deleteListing(deleteTarget)) setDeleteTarget(null)
          }}
        />
      )}
    </main>
  )
}

export default AdminDashboardPage
