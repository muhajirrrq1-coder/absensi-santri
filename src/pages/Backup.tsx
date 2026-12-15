import { useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../services/firebase'
import { useAuth } from '../hooks/useAuth'

const koleksiBackup = [
  'absensi',
  'santri',
  'kelas',
  'kamar',
  'halaqah',
  'jadwal_absensi',
  'nfc_cards',
  'pengaturan',
  'users',
  'audit_logs',
]

export default function Backup() {
  const { role } = useAuth()
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState('')

  const buatBackup = async () => {
    if (role !== 'admin') {
      setPesan('Akses ditolak. Hanya admin yang boleh membuat backup.')
      return
    }

    setLoading(true)
    setPesan('Sedang mengambil data dari Firebase...')

    try {
      const data: Record<string, unknown[]> = {}

      for (const nama of koleksiBackup) {
        const hasil = await getDocs(collection(db, nama))
        data[nama] = hasil.docs.map((dokumen) => ({
          id: dokumen.id,
          ...dokumen.data(),
        }))
      }

      const cadangan = {
        aplikasi: 'Absensi Santri Digital',
        versiFormat: 1,
        waktuBackup: new Date().toISOString(),
        koleksi: data,
      }

      const file = new Blob(
        [JSON.stringify(cadangan, null, 2)],
        { type: 'application/json' },
      )

      const url = URL.createObjectURL(file)
      const tautan = document.createElement('a')
      const tanggal = new Date().toISOString().slice(0, 10)

      tautan.href = url
      tautan.download = `backup-absensi-santri-${tanggal}.json`
      document.body.appendChild(tautan)
      tautan.click()
      tautan.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 10000)

      setPesan('Backup berhasil dibuat. Simpan file dengan aman.')
    } catch (error) {
      console.error('Backup gagal:', error)
      setPesan('Backup gagal. Periksa koneksi internet dan izin akses Firebase.')
    } finally {
      setLoading(false)
    }
  }

  if (role !== 'admin') {
    return <p className="rounded-xl bg-red-50 p-4 text-red-700">Akses khusus admin.</p>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-hijau-900">Backup Database</h1>
        <p className="mt-2 text-sm text-slate-600">
          Buat salinan data aplikasi dan simpan di perangkat.
        </p>
      </div>

      <div className="rounded-xl border border-hijau-100 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">Cadangan data manual</h2>
        <p className="mt-2 text-sm text-slate-600">
          Backup mencakup 10 koleksi database, kecuali template wajah.
          File disimpan dalam format JSON.
        </p>

        <button
          onClick={buatBackup}
          disabled={loading}
          className="mt-5 rounded-lg bg-hijau-900 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Sedang membuat backup...' : 'Unduh Backup Sekarang'}
        </button>

        {pesan && (
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            {pesan}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Perhatian keamanan:</strong>
        <p className="mt-1">
          Simpan file backup di tempat pribadi yang aman. File ini berisi
          data santri dan akun pengguna. Jangan membagikannya secara umum.
          Template biometrik wajah tidak disertakan.
        </p>
      </div>
    </div>
  )
}
