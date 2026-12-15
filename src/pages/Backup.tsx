import { useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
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

      const tanggal = new Date().toISOString().slice(0, 10)
      const namaFile = `backup-absensi-santri-${tanggal}-${Date.now()}.json`

      setPesan('Sedang membuat file backup...')

      const file = await Filesystem.writeFile({
        path: namaFile,
        data: JSON.stringify(cadangan, null, 2),
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })

      await Share.share({
        title: 'Backup Absensi Santri Digital',
        text: 'Simpan file backup ini di tempat yang aman.',
        files: [file.uri],
        dialogTitle: 'Simpan Backup Database',
      })

      setPesan('File backup sudah dibuat. Pilih Files atau pengelola file pada menu berbagi, lalu simpan ke folder Download.')
    } catch (error) {
      console.error('Backup gagal:', error)
      setPesan('Backup gagal atau proses berbagi dibatalkan. Silakan coba lagi.')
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
          Template biometrik wajah tidak disertakan. Backup ini belum mencakup
          akun Firebase Authentication dan file Storage.
        </p>
      </div>
    </div>
  )
}
