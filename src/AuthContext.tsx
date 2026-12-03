import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db } from './firebase'
import type { UserProfile } from './types'

export type { UserProfile, UserRole } from './types'

type AuthContextValue = {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readUserProfile(data: Record<string, unknown>): UserProfile | null {
  const { fullName, phone, email, role } = data

  if (
    typeof fullName !== 'string' ||
    typeof phone !== 'string' ||
    typeof email !== 'string' ||
    (role !== 'renter' && role !== 'landlord' && role !== 'admin') ||
    (data.isVerified !== undefined && typeof data.isVerified !== 'boolean')
  ) {
    return null
  }

  return { fullName, phone, email, role, isVerified: data.isVerified === true }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined

    const unsubscribeAuth = onAuthStateChanged(auth, (nextUser) => {
      unsubscribeProfile?.()
      setUser(nextUser)
      setProfile(null)

      if (!nextUser) {
        setLoading(false)
        return
      }

      setLoading(true)
      unsubscribeProfile = onSnapshot(
        doc(db, 'users', nextUser.uid),
        (snapshot) => {
          if (!snapshot.exists()) {
            setProfile(null)
            setLoading(false)
            return
          }

          const nextProfile = readUserProfile(snapshot.data())
          if (!nextProfile) {
            console.error(`Invalid user profile for account ${nextUser.uid}.`)
          }
          setProfile(nextProfile)
          setLoading(false)
        },
        (error) => {
          console.error('Unable to load the signed-in user profile.', error)
          setProfile(null)
          setLoading(false)
        },
      )
    })

    return () => {
      unsubscribeAuth()
      unsubscribeProfile?.()
    }
  }, [])

  async function logout() {
    await signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return context
}
