import { useEffect, useState } from 'react'
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import { Icon } from '../components/Icon'
import { db } from '../firebase'
import { formatDateTime } from '../lib/format'
import type { UserNotification, UserRole } from '../types'

function getNotificationPath(notification: UserNotification, role: UserRole | undefined): string {
  const safeHome = role === 'landlord' ? '/landlord' : role === 'admin' ? '/admin' : '/browse'
  switch (notification.type) {
    case 'viewing_requested':
      return role === 'landlord' ? '/landlord?tab=requests' : safeHome
    case 'viewing_confirmed':
    case 'viewing_declined':
    case 'viewing_cancelled':
    case 'viewing_completed':
      return role === 'renter' ? '/renter?tab=viewings' : safeHome
    case 'review_left':
      return role === 'landlord' ? '/landlord?tab=reviews' : safeHome
    case 'report':
      return role === 'admin' ? '/admin?tab=reports' : safeHome
    default:
      return notification.link.startsWith('/') && !notification.link.startsWith('//')
        ? notification.link
        : safeHome
  }
}

function NotificationsPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<UserNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', user.uid)),
      (snapshot) => {
        const values = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as UserNotification)
        values.sort((left, right) => right.createdAt.toMillis() - left.createdAt.toMillis())
        setNotifications(values)
        setLoading(false)
      },
      (error) => {
        console.error('Unable to load notifications.', error)
        setErrorMessage('Unable to load notifications. Please try again.')
        setLoading(false)
      },
    )
  }, [user])

  async function openNotification(notification: UserNotification) {
    setErrorMessage('')
    try {
      if (!notification.isRead) {
        await updateDoc(doc(db, 'notifications', notification.id), { isRead: true })
      }
      navigate(getNotificationPath(notification, profile?.role))
    } catch (error) {
      console.error('Unable to mark notification as read.', error)
      setErrorMessage('Unable to open this notification. Please try again.')
    }
  }

  async function markAllAsRead() {
    const unread = notifications.filter((notification) => !notification.isRead)
    if (unread.length === 0) return
    setSaving(true)
    setErrorMessage('')
    try {
      for (let offset = 0; offset < unread.length; offset += 500) {
        const batch = writeBatch(db)
        unread.slice(offset, offset + 500).forEach((notification) => {
          batch.update(doc(db, 'notifications', notification.id), { isRead: true })
        })
        await batch.commit()
      }
    } catch (error) {
      console.error('Unable to mark all notifications as read.', error)
      setErrorMessage('Some notifications could not be marked as read. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const unreadCount = notifications.filter((notification) => !notification.isRead).length
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <PageHeader
        icon="bell"
        title="Notifications"
        subtitle={`${unreadCount} unread · You’ll find your latest updates here.`}
        eyebrow="Updates"
        action={
          <button type="button" disabled={saving || unreadCount === 0} onClick={markAllAsRead} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-green-200 bg-white px-4 text-sm font-semibold text-green-900 hover:bg-green-50 disabled:opacity-50">
            {saving ? 'Updating…' : 'Mark all as read'}
          </button>
        }
      />

      {errorMessage && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
      {loading ? (
        <LoadingSpinner label="Loading notifications..." className="justify-center py-10" />
      ) : notifications.length === 0 ? (
        <div className="mt-5">
          <EmptyState icon="key" title="You’re all caught up" description="New updates will appear here when there’s something to share." />
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {notifications.map((notification) => (
            <li key={notification.id}>
              <button
                type="button"
                onClick={() => openNotification(notification)}
                className={`w-full rounded-2xl border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-green-300 hover:shadow-md ${
                  notification.isRead ? 'border-green-100 bg-white' : 'border-green-200 bg-white'
                }`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="flex items-start gap-3">
                    <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${notification.isRead ? 'bg-slate-100 text-slate-700' : 'bg-green-50 text-green-800'}`}><Icon name="bell" size={17} /></span>
                    <span className="text-base leading-relaxed text-slate-800">{notification.message}</span>
                  </span>
                  {!notification.isRead && <span className="mt-1 shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-900">New</span>}
                </span>
                <span className="mt-3 block pl-12 text-sm text-slate-600">{formatDateTime(notification.createdAt)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default NotificationsPage
