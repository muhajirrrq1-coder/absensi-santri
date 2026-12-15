import { useEffect, useState } from 'react'
import { versiSaatIni, riwayatVersi } from '../data/riwayatVersi'
import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, BookOpen, CalendarClock, CreditCard, GraduationCap, History, Home, LayoutDashboard, LogOut, Menu, ScanFace, Users, X, BedDouble, ClipboardEdit, Sparkles, Database } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

const menu = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, admin: false },
  { to: '/scan-nfc', label: 'Scan NFC', icon: CreditCard, admin: false },
  { to: '/scan-wajah', label: 'Scan wajah', icon: ScanFace, admin: false },
  { to: '/izin', label: 'Izin & sakit', icon: ClipboardEdit, admin: false },
  { to: '/santri', label: 'Data santri', icon: Users, admin: true },
  { to: '/kelas', label: 'Kelas', icon: GraduationCap, admin: true },
  { to: '/kamar', label: 'Kamar', icon: BedDouble, admin: true },
  { to: '/halaqah', label: 'Halaqah', icon: BookOpen, admin: true },
  { to: '/jadwal', label: 'Jadwal absensi', icon: CalendarClock, admin: true },
  { to: '/laporan', label: 'Laporan', icon: BarChart3, admin: false },
  { to: '/audit', label: 'Riwayat aktivitas', icon: History, admin: true },
  { to: '/backup', label: 'Backup Database', icon: Database, admin: true },
  { to: '/pembaruan', label: 'Riwayat Pembaruan', icon: Sparkles, admin: false },
]

export default function Layout() {
  const { role, user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [notifikasiVersi, setNotifikasiVersi] = useState(false)

  useEffect(() => {
    const versiTerakhir = localStorage.getItem('absensi-santri-versi-terakhir-dilihat')
    if (versiTerakhir !== versiSaatIni) {
      setNotifikasiVersi(true)
    }
  }, [])

  const tutupNotifikasiVersi = () => {
    localStorage.setItem('absensi-santri-versi-terakhir-dilihat', versiSaatIni)
    setNotifikasiVersi(false)
  }

  const items = menu.filter((m) => !m.admin || role === 'admin')
  return (
    <div className="min-h-screen lg:flex">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-hijau-900 text-white transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 border-b border-white/10 p-5">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-emas-500 text-hijau-950"><Home size={20} /></div>
          <div>
            <p className="font-display text-base font-bold leading-tight">Absensi Santri Digital</p>
            <p className="text-xs text-emas-400">Disiplin, Tertib, dan Terpantau</p>
          </div>
        </div>
        <nav className="space-y-1 p-3">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-white/10 text-emas-400' : 'text-white/80 hover:bg-white/5'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 border-t border-white/10 p-4 text-sm">
          <p className="truncate text-white/70">{user?.email}</p>
          <p className="mb-2 text-xs text-emas-400">{role}</p>
          <button onClick={logout} className="flex items-center gap-2 text-white/80 hover:text-white"><LogOut size={16} /> Keluar</button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b border-hijau-100 bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          <span className="font-display font-bold text-hijau-900">Absensi Santri Digital</span>
        </header>
        {notifikasiVersi && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                  <Sparkles size={25} />
                </div>
                <div>
                  <h2 className="text-lg font-bold">Pembaruan Aplikasi!</h2>
                  <p className="text-sm text-gray-500">Absensi Santri Digital v{versiSaatIni}</p>
                </div>
              </div>
              <p className="mb-3 text-sm text-gray-600">
                Berikut informasi pembaruan aplikasi:
              </p>
              <div className="max-h-56 space-y-3 overflow-y-auto">
                {riwayatVersi[0]?.perubahan.map((perubahan, index) => (
                  <p key={index} className="flex gap-2 text-sm text-gray-700">
                    <span className="font-bold text-blue-600">✓</span>
                    {perubahan}
                  </p>
                ))}
              </div>
              <button
                onClick={tutupNotifikasiVersi}
                className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
        <main className="mx-auto max-w-6xl p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
