import { bicara } from '../utils/suara'
import { useRef, useState } from 'react'
import { PageTitle, Field } from '../components/ui'
import ScanResult, { type Hasil } from '../components/ScanResult'
import JadwalPicker, { useJadwalAktif } from '../components/JadwalPicker'
import { nfcDidukung, useNFC } from '../hooks/useNFC'
import { catatAbsensi, cariSantriByUid } from '../services/data'

export default function ScanNFC() {
  const [jid, setJid] = useState('')
  const aktif = useJadwalAktif(jid, setJid)
  const [hasil, setHasil] = useState<Hasil | null>(null)
  const [manual, setManual] = useState('')
  const terakhir = useRef({ uid: '', t: 0 })
  const jadwalRef = useRef(aktif.find((j) => j.id === jid))
  jadwalRef.current = aktif.find((j) => j.id === jid)

  const proses = async (uid: string) => {
    uid = uid.trim().toUpperCase()
    if (!uid) return
    const now = Date.now()
    if (terakhir.current.uid === uid && now - terakhir.current.t < 4000) return // anti scan berulang
    terakhir.current = { uid, t: now }
    const j = jadwalRef.current
    if (!j) {
      const pesan = 'Pilih kegiatan aktif terlebih dahulu.'
      setHasil({ ok: false, pesan })
      bicara(pesan)
      return
    }
    const s = await cariSantriByUid(uid)
    if (!s) {
      setHasil({ ok: false, pesan: 'Kartu tidak dikenal atau sudah dinonaktifkan.' })
      bicara('Kartu tidak dikenal.')
      return
    }
    const r = await catatAbsensi(s, j, 'nfc')
    if (r.ok === true) {
      setHasil({ ok: true, santri: s, pesan: `Absen berhasil: ${r.status}.` })
      bicara(r.status === 'terlambat' ? 'Absensi berhasil. Anda tercatat terlambat.' : 'Absensi berhasil. Selamat beraktivitas.')
    } else {
      setHasil({ ok: false, santri: s, pesan: r.pesan || 'Absensi gagal.' })
      bicara(r.alasan === 'ganda' ? 'Santri sudah melakukan absensi.' : 'Absensi gagal. Silakan coba kembali.')
    }
  }
  const nfc = useNFC(proses)

  return (
    <>
      <PageTitle title="Absensi NFC" desc="Tempelkan kartu santri ke bagian belakang HP." />
      <div className="mb-4"><JadwalPicker value={jid} onChange={setJid} list={aktif} /></div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {nfcDidukung()
          ? <button className={`btn ${nfc.aktif ? 'btn-ghost' : 'btn-primary'}`} onClick={nfc.aktif ? nfc.henti : nfc.mulai}>{nfc.aktif ? 'Scan aktif — tekan untuk berhenti' : 'Mulai scan NFC'}</button>
          : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Web NFC tidak tersedia di perangkat ini (butuh Chrome Android + HTTPS). Gunakan NFC reader USB lewat kolom di bawah.</p>}
      </div>
      {nfc.error && <p className="mb-3 text-sm text-red-600">{nfc.error}</p>}
      <ScanResult h={hasil} />
      <div className="mt-6 max-w-sm">
        <Field label="NFC reader USB / input UID manual (tekan Enter)">
          <input className="input" value={manual} autoComplete="off" onChange={(e) => setManual(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { proses(manual); setManual('') } }} />
        </Field>
      </div>
    </>
  )
}
