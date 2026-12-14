import { useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { FileDown, FileSpreadsheet } from 'lucide-react'
import { Badge, Empty, Field, PageTitle } from '../components/ui'
import { todayKey, useCollection, where } from '../services/data'
import type { Absensi, Jadwal, Ref } from '../types'

const hari = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return todayKey(d) }
const warna: Record<string, string> = { hadir: '#16a34a', terlambat: '#d97706', izin: '#2563eb', sakit: '#9333ea', alfa: '#dc2626' }

export default function Laporan() {
  const [dari, setDari] = useState(todayKey()); const [sampai, setSampai] = useState(todayKey())
  const [cari, setCari] = useState(''); const [kelas, setKelas] = useState(''); const [kamar, setKamar] = useState('')
  const [jadwal, setJadwal] = useState(''); const [status, setStatus] = useState('')
  const { items, loading } = useCollection<Absensi>('absensi', [where('tanggal', '>=', dari), where('tanggal', '<=', sampai)], dari + sampai)
  const { items: kl } = useCollection<Ref>('kelas'); const { items: km } = useCollection<Ref>('kamar')
  const { items: jd } = useCollection<Jadwal>('jadwal_absensi')
  const nm = (l: Ref[], id: string) => l.find((x) => x.id === id)?.nama ?? '-'

  const rows = useMemo(() => items.filter((r) =>
    (!cari || `${r.nama} ${r.nis}`.toLowerCase().includes(cari.toLowerCase())) &&
    (!kelas || r.kelasId === kelas) && (!kamar || r.kamarId === kamar) &&
    (!jadwal || r.jadwalId === jadwal) && (!status || r.status === status),
  ).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.nama.localeCompare(b.nama)), [items, cari, kelas, kamar, jadwal, status])

  const ringkas = Object.keys(warna).map((k) => ({ name: k, value: rows.filter((r) => r.status === k).length })).filter((x) => x.value)
  const tabel = () => rows.map((r) => [r.tanggal, r.nis, r.nama, nm(kl, r.kelasId), nm(km, r.kamarId), r.jadwalNama, r.status, r.metode])
  const kepala = ['Tanggal', 'NIS', 'Nama', 'Kelas', 'Kamar', 'Kegiatan', 'Status', 'Metode']

  const excel = () => {
    const ws = XLSX.utils.aoa_to_sheet([kepala, ...tabel()])
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Absensi')
    XLSX.writeFile(wb, `absensi_${dari}_${sampai}.xlsx`)
  }
  const pdf = () => {
    const d = new jsPDF({ orientation: 'landscape' })
    d.setFontSize(14); d.text('Laporan Absensi Santri Digital', 14, 14)
    d.setFontSize(10); d.text(`Periode ${dari} s/d ${sampai}`, 14, 21)
    autoTable(d, { head: [kepala], body: tabel(), startY: 26, headStyles: { fillColor: [15, 61, 46] } })
    d.save(`absensi_${dari}_${sampai}.pdf`)
  }
  const preset = (a: string, b: string) => { setDari(a); setSampai(b) }
  const bulanIni = todayKey().slice(0, 8) + '01'

  return (
    <>
      <PageTitle title="Laporan absensi" desc="Pilih periode dan filter, lalu unduh ke Excel atau PDF.">
        <button className="btn btn-ghost" onClick={excel} disabled={!rows.length}><FileSpreadsheet size={16} /> Excel</button>
        <button className="btn btn-gold" onClick={pdf} disabled={!rows.length}><FileDown size={16} /> PDF</button>
      </PageTitle>
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        <button className="btn btn-ghost" onClick={() => preset(todayKey(), todayKey())}>Harian</button>
        <button className="btn btn-ghost" onClick={() => preset(hari(6), todayKey())}>Mingguan</button>
        <button className="btn btn-ghost" onClick={() => preset(bulanIni, todayKey())}>Bulanan</button>
        <button className="btn btn-ghost" onClick={() => preset(`${new Date().getFullYear()}-01-01`, todayKey())}>Tahunan</button>
      </div>
      <div className="card mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Field label="Dari"><input type="date" className="input" value={dari} onChange={(e) => setDari(e.target.value)} /></Field>
        <Field label="Sampai"><input type="date" className="input" value={sampai} onChange={(e) => setSampai(e.target.value)} /></Field>
        <Field label="Nama / NIS"><input className="input" value={cari} onChange={(e) => setCari(e.target.value)} /></Field>
        <Field label="Status"><select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua</option>{Object.keys(warna).map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Kelas"><select className="input" value={kelas} onChange={(e) => setKelas(e.target.value)}><option value="">Semua</option>{kl.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></Field>
        <Field label="Kamar"><select className="input" value={kamar} onChange={(e) => setKamar(e.target.value)}><option value="">Semua</option>{km.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></Field>
        <Field label="Kegiatan"><select className="input" value={jadwal} onChange={(e) => setJadwal(e.target.value)}><option value="">Semua</option>{jd.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></Field>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <h2 className="mb-2 font-bold text-hijau-900">Ringkasan ({rows.length} catatan)</h2>
          {ringkas.length === 0 ? <Empty text="Tidak ada data." /> : (
            <div className="h-52"><ResponsiveContainer><PieChart><Pie data={ringkas} dataKey="value" nameKey="name" label>{ringkas.map((x) => <Cell key={x.name} fill={warna[x.name]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
          )}
        </div>
        <div className="card overflow-x-auto p-0 lg:col-span-2">
          {loading ? <Empty text="Memuat…" /> : rows.length === 0 ? <Empty text="Tidak ada data pada filter ini." /> : (
            <table className="w-full"><thead><tr>{kepala.map((k) => <th key={k} className="th">{k}</th>)}</tr></thead>
              <tbody>{rows.slice(0, 300).map((r) => (
                <tr key={r.id}><td className="td">{r.tanggal}</td><td className="td">{r.nis}</td><td className="td">{r.nama}</td><td className="td">{nm(kl, r.kelasId)}</td><td className="td">{nm(km, r.kamarId)}</td><td className="td">{r.jadwalNama}</td><td className="td"><Badge status={r.status} /></td><td className="td">{r.metode}</td></tr>
              ))}</tbody></table>
          )}
        </div>
      </div>
    </>
  )
}
