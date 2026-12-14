import { bicara } from '../utils/suara'
import { useEffect, useRef, useState } from 'react'
import { collection, doc, getDocs, setDoc } from 'firebase/firestore'
import { db } from '../services/firebase'
import { PageTitle } from '../components/ui'
import ScanResult, { type Hasil } from '../components/ScanResult'
import JadwalPicker, { useJadwalAktif } from '../components/JadwalPicker'
import { catatAbsensi, logAudit, useCollection } from '../services/data'
import { useAuth } from '../hooks/useAuth'
import { deteksi, hentiKamera, jarakWajah, muatModel, mulaiKamera } from '../utils/face'
import type { Santri } from '../types'

interface Templ { santriId: string; vektor: number[] }

export default function ScanWajah() {
  const { role } = useAuth()
  const [jid, setJid] = useState('')
  const aktif = useJadwalAktif(jid, setJid)
  const { items: santri } = useCollection<Santri>('santri')
  const { items: pengaturan } = useCollection<{ id: string; toleransi?: number }>('pengaturan')
  const toleransi = pengaturan.find((p) => p.id === 'umum')?.toleransi ?? 0.5
  const [hasil, setHasil] = useState<Hasil | null>(null)
  const [info, setInfo] = useState('Memuat model wajah…')
  const [manualId, setManualId] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const ref = useRef({ santri, jadwal: aktif.find((j) => j.id === jid), toleransi, templ: [] as Templ[] })
  ref.current.santri = santri; ref.current.jadwal = aktif.find((j) => j.id === jid); ref.current.toleransi = toleransi

  useEffect(() => {
    let stop = false
    let stream: MediaStream | null = null
    let timer: number | undefined
    ;(async () => {
      try {
        await muatModel()
        ref.current.templ = (await getDocs(collection(db, 'face_templates'))).docs.map((d) => d.data() as Templ)
        stream = await mulaiKamera(video.current!)
      } catch (e: any) { setInfo(`Gagal membuka kamera/model: ${e?.message ?? e}. Kamera butuh HTTPS atau localhost.`); return }

      let jeda = 0
      const loop = async () => {
        if (stop) return
        if (Date.now() < jeda) { timer = window.setTimeout(loop, 300); return }
        const r = await deteksi(video.current!).catch(() => undefined)
        if (!r) {
          setInfo('Hadapkan wajah ke kamera.')
        } else {
          setInfo('Wajah terdeteksi. Mencocokkan…')
        }
        if (r) {
          const { templ, santri: sl, jadwal: j, toleransi: tol } = ref.current
          let best: { id: string; d: number } | null = null
          for (const t of templ) { const d = jarakWajah(r.descriptor, t.vektor); if (!best || d < best.d) best = { id: t.santriId, d } }
          jeda = Date.now() + 3500
          const s = best && best.d <= tol ? sl.find((x) => x.id === best!.id) : null
          if (!s) {
            const pesan = 'Wajah tidak dikenali. Gunakan verifikasi manual di bawah.'
            setHasil({ ok: false, pesan })
            bicara('Wajah tidak dikenali.')
          } else if (!j) {
            const pesan = 'Pilih kegiatan aktif.'
            setHasil({ ok: false, santri: s, pesan })
            bicara(pesan)
          } else {
            const h = await catatAbsensi(s, j, 'wajah')
            if (h.ok === true) {
              setHasil({ ok: true, santri: s, pesan: `Absen berhasil: ${h.status}.` })
              bicara(h.status === 'terlambat' ? 'Absensi berhasil. Anda tercatat terlambat.' : 'Absensi berhasil. Selamat beraktivitas.')
            } else {
              setHasil({ ok: false, santri: s, pesan: h.pesan })
              bicara(h.alasan === 'ganda' ? 'Santri sudah melakukan absensi.' : 'Absensi gagal. Silakan coba kembali.')
            }
          }
        }
        timer = window.setTimeout(loop, 250)
      }
      loop()
    })()
    return () => { stop = true; clearTimeout(timer); hentiKamera(stream) }
  }, [])

  const manual = async () => {
    const s = santri.find((x) => x.id === manualId); const j = ref.current.jadwal
    if (!s || !j) return
    const h = await catatAbsensi(s, j, 'manual')
    logAudit('absen manual', `${s.id}:${j.id}`).catch(console.error)
    if (h.ok === true) {
      setHasil({ ok: true, santri: s, pesan: `Absen manual berhasil: ${h.status}.` })
      bicara(h.status === 'terlambat' ? 'Absensi berhasil. Anda tercatat terlambat.' : 'Absensi berhasil. Selamat beraktivitas.')
    } else {
      setHasil({ ok: false, santri: s, pesan: h.pesan })
      bicara(h.alasan === 'ganda' ? 'Santri sudah melakukan absensi.' : 'Absensi gagal. Silakan coba kembali.')
    }
  }
  const simpanTol = async (v: number) => { await setDoc(doc(db, 'pengaturan', 'umum'), { toleransi: v }, { merge: true }); await logAudit('ubah toleransi wajah', String(v)) }

  return (
    <>
      <PageTitle title="Absensi wajah" desc="Santri menghadap kamera dan berkedip sekali." />
      <div className="mb-4"><JadwalPicker value={jid} onChange={setJid} list={aktif} /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <video ref={video} playsInline muted className="aspect-[4/3] w-full -scale-x-100 rounded-xl bg-black object-cover" />
          <p className="mt-2 text-sm text-slate-600">{info}</p>
        </div>
        <div className="space-y-4">
          <ScanResult h={hasil} />
          <div className="card space-y-2">
            <h2 className="font-bold text-hijau-900">Verifikasi manual</h2>
            <p className="text-sm text-slate-500">Jika wajah gagal dikenali, petugas memilih santri secara manual. Tercatat di riwayat aktivitas.</p>
            <select className="input" value={manualId} onChange={(e) => setManualId(e.target.value)}>
              <option value="">Pilih santri…</option>
              {santri.filter((s) => s.aktif).sort((a, b) => a.nama.localeCompare(b.nama)).map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.nis})</option>)}
            </select>
            <button className="btn btn-primary" disabled={!manualId} onClick={manual}>Catat hadir</button>
          </div>
          {role === 'admin' && (
            <div className="card">
              <label className="label" htmlFor="tol">Batas toleransi pencocokan: {toleransi.toFixed(2)}</label>
              <input id="tol" type="range" min="0.3" max="0.7" step="0.01" value={toleransi} onChange={(e) => simpanTol(Number(e.target.value))} className="w-full" />
              <p className="text-xs text-slate-500">Makin kecil makin ketat (lebih aman, lebih sering gagal). Disarankan 0.45–0.55.</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
