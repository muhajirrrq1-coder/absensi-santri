import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageTitle, Stat, Badge, Empty } from '../components/ui'
import { todayKey, useCollection, where } from '../services/data'
import type { Absensi, Jadwal, Santri } from '../types'

export default function Dashboard() {
  const today = todayKey()
  const { items: santri } = useCollection<Santri>('santri')
  const { items: jadwal } = useCollection<Jadwal>('jadwal_absensi')
  const { items: absen } = useCollection<Absensi>('absensi', [where('tanggal', '==', today)], today)
  const [jid, setJid] = useState('')
  const aktifJadwal = jadwal.filter((j) => j.aktif)
  const sel = jid || aktifJadwal[0]?.id || ''

  const stat = useMemo(() => {
    const total = santri.filter((s) => s.aktif).length
    const rows = absen.filter((a) => a.jadwalId === sel)
    const c = (s: string) => rows.filter((r) => r.status === s).length
    const hadir = c('hadir'), terlambat = c('terlambat'), izin = c('izin') + c('sakit')
    const alfa = Math.max(0, total - rows.length) + c('alfa')
    const persen = total ? Math.round(((hadir + terlambat) / total) * 100) : 0
    return { total, hadir, terlambat, izin, alfa, persen, rows }
  }, [santri, absen, sel])

  const chart = [
    { n: 'Hadir', v: stat.hadir }, { n: 'Terlambat', v: stat.terlambat },
    { n: 'Izin/Sakit', v: stat.izin }, { n: 'Tidak hadir', v: stat.alfa },
  ]
  return (
    <>
      <PageTitle title="Dashboard" desc={`Rekap kehadiran hari ini, ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}`}>
        <select className="input" value={sel} onChange={(e) => setJid(e.target.value)} aria-label="Kegiatan">
          {aktifJadwal.length === 0 && <option value="">Belum ada jadwal aktif</option>}
          {aktifJadwal.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}
        </select>
      </PageTitle>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Total santri aktif" value={stat.total} />
        <Stat label="Hadir" value={stat.hadir} tone="text-green-700" />
        <Stat label="Terlambat" value={stat.terlambat} tone="text-amber-600" />
        <Stat label="Izin / sakit" value={stat.izin} tone="text-blue-700" />
        <Stat label="Tidak hadir" value={stat.alfa} tone="text-red-600" />
        <Stat label="Persentase kehadiran" value={`${stat.persen}%`} tone="text-emas-500" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-bold text-hijau-900">Grafik kehadiran</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="n" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Bar dataKey="v" fill="#0f3d2e" radius={[4, 4, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h2 className="mb-3 font-bold text-hijau-900">Absen terbaru</h2>
          {stat.rows.length === 0 ? <Empty text="Belum ada yang absen pada kegiatan ini." /> : (
            <ul className="divide-y divide-slate-100">
              {stat.rows.slice(0, 8).map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2 text-sm"><span>{r.nama}</span><Badge status={r.status} /></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
