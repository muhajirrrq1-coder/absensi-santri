import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Home } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { firebaseReady } from '../services/firebase'

export default function Login() {
  const { user, role, roleError, login, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (!loading && user && role) return <Navigate to="/" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      await login(email, pass)
    } catch (error: any) {
      const code = error?.code
      if (!navigator.onLine || code === 'auth/network-request-failed') {
        setErr('Koneksi internet bermasalah. Periksa internet dan coba lagi.')
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setErr('Email atau kata sandi salah.')
      } else {
        setErr('Login gagal. Silakan coba lagi.')
      }
    }
    setBusy(false)
  }
  return (
    <div className="grid min-h-screen place-items-center bg-hijau-900 p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-xl bg-emas-500 text-hijau-950"><Home /></div>
          <h1 className="text-xl font-bold text-hijau-900">Absensi Santri Digital</h1>
          <p className="text-sm text-slate-500">Disiplin, Tertib, dan Terpantau</p>
        </div>
        {!firebaseReady && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Firebase belum dikonfigurasi. Isi file <code>.env</code> (lihat README).</p>}
        {roleError && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{roleError}</p>}
        {user && !role && !roleError && !loading && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Akun belum punya peran. Minta admin menambahkan dokumen di koleksi <code>users</code>.</p>}
        <label className="label" htmlFor="em">Email</label>
        <input id="em" className="input mb-3" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label className="label" htmlFor="pw">Kata sandi</label>
        <input id="pw" className="input mb-4" type="password" value={pass} onChange={(e) => setPass(e.target.value)} required />
        {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
      </form>
    </div>
  )
}
