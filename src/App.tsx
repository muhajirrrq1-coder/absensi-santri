import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Santri from './pages/Santri'
import Master from './pages/Master'
import ScanNFC from './pages/ScanNFC'
import ScanWajah from './pages/ScanWajah'
import Izin from './pages/Izin'
import Laporan from './pages/Laporan'
import Audit from './pages/Audit'
import Pembaruan from './pages/Pembaruan'
import Backup from './pages/Backup'

function Guard({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, role, loading } = useAuth()
  if (loading) return <p className="p-8 text-slate-500">Memuat…</p>
  if (!user || !role) return <Navigate to="/login" replace />
  if (admin && role !== 'admin') return <Navigate to="/" replace />
  return <>{children}</>
}
const nama = [{ key: 'nama', label: 'Nama', type: 'text' as const }]

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Guard><Layout /></Guard>}>
            <Route index element={<Dashboard />} />
            <Route path="scan-nfc" element={<ScanNFC />} />
            <Route path="scan-wajah" element={<ScanWajah />} />
            <Route path="izin" element={<Izin />} />
            <Route path="laporan" element={<Laporan />} />
            <Route path="santri" element={<Guard admin><Santri /></Guard>} />
            <Route path="kelas" element={<Guard admin><Master koleksi="kelas" judul="Kelas" desc="Daftar kelas." fields={nama} /></Guard>} />
            <Route path="kamar" element={<Guard admin><Master koleksi="kamar" judul="Kamar" desc="Daftar kamar asrama." fields={nama} /></Guard>} />
            <Route path="halaqah" element={<Guard admin><Master koleksi="halaqah" judul="Halaqah" desc="Kelompok halaqah." fields={nama} /></Guard>} />
            <Route path="jadwal" element={<Guard admin><Master koleksi="jadwal_absensi" judul="Jadwal absensi" desc="Contoh: Subuh, Dzuhur, Kegiatan Malam." fields={[
              ...nama, { key: 'mulai', label: 'Jam mulai', type: 'time' }, { key: 'selesai', label: 'Jam selesai', type: 'time' },
              { key: 'batasTerlambat', label: 'Terlambat setelah (menit)', type: 'number', default: 10 }, { key: 'aktif', label: 'Status', type: 'check' }]} /></Guard>} />
            <Route path="audit" element={<Guard admin><Audit /></Guard>} />
            <Route path="backup" element={<Guard admin><Backup /></Guard>} />
            <Route path="pembaruan" element={<Pembaruan />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
