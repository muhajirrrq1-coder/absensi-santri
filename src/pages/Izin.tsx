import { useState } from 'react'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db, auth } from '../services/firebase'
import { logAudit, todayKey, useCollection } from '../services/data'
import { Field, PageTitle } from '../components/ui'
import type { Jadwal, Santri } from '../types'

export default function Izin() {
  const { items: santri } = useCollection<Santri>('santri')
  const { items: jadwal } = useCollection<Jadwal>('jadwal_absensi')
  const [sid, setSid] = useState(''); const [jid, setJid] = useState('')
  const [status, setStatus] = useState<'izin' | 'sakit'>('izin'); const [tgl, setTgl] = useState(todayKey())
  const [ket, setKet] = useState(''); const [msg, setMsg] = useState('')

  const simpan = async () => {
    const s = santri.find((x) => x.id === sid); const j = jadwal.find((x) => x.id === jid)
    if (!s || !j) return
    try {
      await setDoc(doc(db, 'absensi', `${tgl}_${j.id}_${s.id}`), {
        tanggal: tgl, santriId: s.id, nama: s.nama, nis: s.nis, kelasId: s.kelasId, kamarId: s.kamarId,
        jadwalId: j.id, jadwalNama: j.nama, status, metode: 'manual', keterangan: ket,
        waktu: serverTimestamp(), petugas: auth.currentUser?.uid ?? '',
      })
      await logAudit(`catat ${status}`, `${s.id}:${j.id}:${tgl}`)
      setMsg(`${s.nama} dicatat ${status}.`)
    } catch { setMsg('Gagal: santri sudah punya catatan untuk kegiatan ini.') }
  }
  return (
    <>
      <PageTitle title="Izin & sakit" desc="Catat santri yang izin atau sakit agar tidak terhitung tidak hadir." />
      <div className="card grid max-w-xl gap-3">
        <Field label="Santri"><select className="input" value={sid} onChange={(e) => setSid(e.target.value)}><option value="">Pilih…</option>{santri.filter((s) => s.aktif).map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.nis})</option>)}</select></Field>
        <Field label="Kegiatan"><select className="input" value={jid} onChange={(e) => setJid(e.target.value)}><option value="">Pilih…</option>{jadwal.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}</select></Field>
        <Field label="Status"><select className="input" value={status} onChange={(e) => setStatus(e.target.value as 'izin' | 'sakit')}><option value="izin">Izin</option><option value="sakit">Sakit</option></select></Field>
        <Field label="Tanggal"><input type="date" className="input" value={tgl} onChange={(e) => setTgl(e.target.value)} /></Field>
        <Field label="Keterangan"><input className="input" value={ket} onChange={(e) => setKet(e.target.value)} /></Field>
        <button className="btn btn-primary" disabled={!sid || !jid} onClick={simpan}>Simpan</button>
        {msg && <p className="text-sm text-slate-700">{msg}</p>}
      </div>
    </>
  )
}
