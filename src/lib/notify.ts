import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import type { NotificationType } from '../types'

export async function createNotification(
  userId: string,
  message: string,
  link: string,
  type: NotificationType,
) {
  await addDoc(collection(db, 'notifications'), {
    userId,
    message,
    link,
    type,
    isRead: false,
    createdAt: serverTimestamp(),
  })
}
