import { useEffect, useRef, useState } from 'react'
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../services/firebase'
import { logAudit } from '../services/data'
import { deteksi, gabungDeskriptor, hentiKamera, muatModel, mulaiKamera } from '../utils/face'

/** Mengambil 5 sampel wajah, merata-ratakan, lalu menyimpan vektor 128 angka (bukan foto). */
export default function FaceEnroll({ santriId, onDone }: { santriId: string; onDone: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [msg, setMsg] = useState('Memuat model wajah…')
  const [setuju, setSetuju] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let batal = false
    ;(async () => {
      try {
        await muatModel()
        if (batal || !video.current) return
        stream.current = await mulaiKamera(video.current)
        setMsg('Kamera siap. Centang persetujuan, lalu tekan Daftarkan wajah.')
      } catch (e: any) { setMsg(`Kamera/model gagal: ${e?.message ?? e}`) }
    })()
    return () => { batal = true; hentiKamera(stream.current) }
  }, [])

  const ambil = async () => {
    if (!video.current) return
    setBusy(true)
    const sampel: Float32Array[] = []
    for (let i = 0; i < 12 && sampel.length < 5; i++) {
      setMsg(`Mengambil sampel ${sampel.length + 1}/5… hadap kamera, gerakkan kepala sedikit.`)
      const r = await deteksi(video.current)
      if (r) sampel.push(r.descriptor)
      await new Promise((ok) => setTimeout(ok, 400))
    }
    if (sampel.length < 3) { setMsg('Wajah kurang terlihat. Perbaiki cahaya dan coba lagi.'); setBusy(false); return }
    const vektor = gabungDeskriptor(sampel)
    await setDoc(doc(db, 'face_templates', santriId), { santriId, vektor, versi: 1, diperbarui: serverTimestamp() })
    await updateDoc(doc(db, 'santri', santriId), { wajahTerdaftar: true })
    await logAudit('daftar wajah', santriId)
    setMsg('Wajah berhasil didaftarkan.')
    setBusy(false)
    setTimeout(onDone, 800)
  }

  return (
    <div>
      <video ref={video} playsInline muted className="mb-3 aspect-[4/3] w-full rounded-lg bg-black object-cover" />
      <p className="mb-3 text-sm text-slate-600">{msg}</p>
      <label className="mb-3 flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
        Santri/wali telah diberi tahu dan menyetujui penggunaan data wajah untuk absensi. Yang disimpan hanya vektor angka, bukan foto.
      </label>
      <button className="btn btn-primary" disabled={!setuju || busy} onClick={ambil}>Daftarkan wajah</button>
    </div>
  )
}
