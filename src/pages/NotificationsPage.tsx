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
import BackButton from '../components/BackButton'
import LoadingSpinner from '../components/LoadingSpinner'
import { db } from '../firebase'
import { formatDateTime } from '../lib/format'
import type { UserNotification, UserRole } from '../types'

function getNotificationPath(notification: UserNotification, role: UserRole | undefined): string {
  switch (notification.type) {
    case 'viewing_requested':
      return role === 'landlord' ? '/landlord?tab=requests' : '/browse'
    case 'viewing_confirmed':
    case 'viewing_declined':
    case 'viewing_cancelled':
    case 'viewing_completed':
      return role === 'renter' ? '/renter?tab=viewings' : '/browse'
    case 'review_left':
      return role === 'landlord' ? '/landlord?tab=reviews' : '/browse'
    case 'report':
      return role === 'admin' ? '/admin?tab=reports' : '/browse'
    default:
      return notification.link.startsWith('/') && !notification.link.startsWith('//')
        ? notification.link
        : '/browse'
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
  const dashboardPath = profile?.role === 'admin'
    ? '/admin'
    : profile?.role === 'landlord'
      ? '/landlord'
      : '/renter'

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <BackButton fallbackTo={dashboardPath} />
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-green-700">Updates</p>
          <h1 className="mt-1 text-2xl font-bold text-green-950">Notifications</h1>
          <p className="mt-1 text-sm text-gray-600">{unreadCount} unread</p>
        </div>
        <button type="button" disabled={saving || unreadCount === 0} onClick={markAllAsRead} className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50 disabled:opacity-50">
          {saving ? 'Updating...' : 'Mark all as read'}
        </button>
      </header>

      {errorMessage && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
      {loading ? (
        <LoadingSpinner label="Loading notifications..." className="justify-center py-10" />
      ) : notifications.length === 0 ? (
        <p className="mt-5 rounded-xl bg-white p-8 text-center text-sm text-gray-600">You’re all caught up. New updates will appear here.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {notifications.map((notification) => (
            <li key={notification.id}>
              <button
                type="button"
                onClick={() => openNotification(notification)}
                className={`w-full rounded-xl border p-4 text-left transition hover:border-green-200 ${
                  notification.isRead ? 'border-gray-100 bg-white' : 'border-green-200 bg-green-50'
                }`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="text-sm text-gray-800">{notification.message}</span>
                  {!notification.isRead && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-green-600" aria-label="Unread" />}
                </span>
                <span className="mt-2 block text-xs text-gray-500">{formatDateTime(notification.createdAt)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default NotificationsPage
