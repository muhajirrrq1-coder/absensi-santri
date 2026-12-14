import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../services/firebase'
import { logAudit } from '../services/data'
import type { Role } from '../types'

interface Ctx {
  user: User | null
  role: Role | null
  roleError: string | null
  loading: boolean
  login: (e: string, p: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthCtx = createContext<Ctx>(null as unknown as Ctx)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [roleError, setRoleError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    setUser(u)
    setRole(null)
    setRoleError(null)

    if (u) {
      try {
        const snap = await getDoc(doc(db, 'users', u.uid))
        setRole(snap.exists() ? (snap.data().role as Role) : null)
      } catch (error) {
        console.error('Gagal memeriksa role:', error)
        setRoleError('Tidak dapat memeriksa hak akses. Periksa koneksi internet dan coba lagi.')
      }
    }

    setLoading(false)
  }), [])

  const login = async (e: string, p: string) => {
    await signInWithEmailAndPassword(auth, e, p)
    logAudit('login').catch(console.error)
  }

  const logout = async () => {
    await logAudit('logout')
    await signOut(auth)
  }

  return (
    <AuthCtx.Provider value={{ user, role, roleError, loading, login, logout }}>
      {children}
    </AuthCtx.Provider>
  )
}
