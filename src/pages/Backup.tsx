import { useState } from 'react'
import {
  collection,
  getDocs,
  doc,
  writeBatch,
  Timestamp,
} from 'firebase/firestore'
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

const koleksiRestore = [
  'santri',
  'kelas',
  'kamar',
  'halaqah',
  'jadwal_absensi',
  'nfc_cards',
  'pengaturan',
]

type DokumenRestore = {
  id: string
  [key: string]: unknown
}

type DataRestore = {
  aplikasi: string
  versiFormat: number
  koleksi: Record<string, DokumenRestore[]>
}

function ubahTimestamp(nilai: unknown): unknown {
  if (Array.isArray(nilai)) {
    return nilai.map(ubahTimestamp)
  }

  if (nilai && typeof nilai === 'object') {
    const objek = nilai as Record<string, unknown>

    if (
      objek.type === 'firestore/timestamp/1.0' &&
      typeof objek.seconds === 'number' &&
      typeof objek.nanoseconds === 'number'
    ) {
      return new Timestamp(objek.seconds, objek.nanoseconds)
    }

    return Object.fromEntries(
      Object.entries(objek).map(([kunci, isi]) => [
        kunci,
        ubahTimestamp(isi),
      ]),
    )
  }

  return nilai
}

function validasiBackup(data: unknown): DataRestore {
  if (!data || typeof data !== 'object') {
    throw new Error('Isi file bukan objek backup yang valid.')
  }

  const backup = data as Record<string, unknown>

  if (
    backup.aplikasi !== 'Absensi Santri Digital' ||
    backup.versiFormat !== 1 ||
    !backup.koleksi ||
    typeof backup.koleksi !== 'object'
  ) {
    throw new Error('File bukan backup Absensi Santri Digital yang didukung.')
  }

  const koleksi = backup.koleksi as Record<string, unknown>
  const hasil: Record<string, DokumenRestore[]> = {}

  for (const nama of koleksiRestore) {
    const daftar = koleksi[nama]

    if (daftar === undefined) {
      hasil[nama] = []
      continue
    }

    if (!Array.isArray(daftar)) {
      throw new Error(`Format koleksi ${nama} tidak valid.`)
    }

    hasil[nama] = daftar.map((item, indeks) => {
      if (
        !item ||
        typeof item !== 'object' ||
        Array.isArray(item) ||
        typeof (item as Record<string, unknown>).id !== 'string' ||
        !(item as Record<string, unknown>).id ||
        (String((item as Record<string, unknown>).id).length > 1500) ||
        String((item as Record<string, unknown>).id).includes('/')
      ) {
        throw new Error(`Dokumen ${nama} nomor ${indeks + 1} tidak valid.`)
      }

      return item as DokumenRestore
    })
  }

  const total = Object.values(hasil).reduce(
    (jumlah, daftar) => jumlah + daftar.length,
    0,
  )

  if (total === 0) {
    throw new Error('Tidak ada data master yang bisa dipulihkan.')
  }

  return {
    aplikasi: backup.aplikasi as string,
    versiFormat: backup.versiFormat as number,
    koleksi: hasil,
  }
}

export default function Backup() {
  const { role } = useAuth()
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState('')
  const [fileRestore, setFileRestore] = useState<File | null>(null)
  const [dataRestore, setDataRestore] = useState<DataRestore | null>(null)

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

  const pilihFile = async (file: File | undefined) => {
    setFileRestore(null)
    setDataRestore(null)
    setPesan('')

    if (!file) return

    if (!file.name.toLowerCase().endsWith('.json')) {
      setPesan('Pilih file backup dengan format .json.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setPesan('Ukuran file terlalu besar. Maksimal 10 MB.')
      return
    }

    try {
      const isi = await file.text()
      const hasil = validasiBackup(JSON.parse(isi))

      setFileRestore(file)
      setDataRestore(hasil)
      setPesan('File backup valid dan siap dipulihkan.')
    } catch (error) {
      console.error('Validasi backup gagal:', error)
      setPesan(
        error instanceof Error
          ? error.message
          : 'File backup tidak dapat dibaca.',
      )
    }
  }

  const pulihkanBackup = async () => {
    if (role !== 'admin' || !dataRestore || !fileRestore) {
      setPesan('Pilih file backup yang valid terlebih dahulu.')
      return
    }

    const total = koleksiRestore.reduce(
      (jumlah, nama) => jumlah + dataRestore.koleksi[nama].length,
      0,
    )

    const setuju = window.confirm(
      `Pulihkan ${total} dokumen dari file ${fileRestore.name}?\n\nDokumen dengan ID yang sama akan ditimpa. Dokumen lain tidak dihapus. Pastikan Anda sudah memiliki backup terbaru.`,
    )

    if (!setuju) return

    setLoading(true)
    setPesan('Sedang memulihkan data... Jangan tutup aplikasi.')

    try {
      const daftar: {
        nama: string
        id: string
        data: Record<string, unknown>
      }[] = []

      for (const nama of koleksiRestore) {
        for (const item of dataRestore.koleksi[nama]) {
          const { id, ...isi } = item

          daftar.push({
            nama,
            id,
            data: ubahTimestamp(isi) as Record<string, unknown>,
          })
        }
      }

      for (let i = 0; i < daftar.length; i += 450) {
        const batch = writeBatch(db)

        for (const item of daftar.slice(i, i + 450)) {
          batch.set(
            doc(db, item.nama, item.id),
            item.data,
          )
        }

        await batch.commit()
      }

      setPesan(
        `Restore berhasil. ${total} dokumen dari ${koleksiRestore.length} koleksi telah diproses.`,
      )
      setFileRestore(null)
      setDataRestore(null)
    } catch (error) {
      console.error('Restore gagal:', error)
      setPesan(
        'Restore gagal. Sebagian batch mungkin sudah tersimpan. Periksa koneksi dan data sebelum mencoba lagi.',
      )
    } finally {
      setLoading(false)
    }
  }

  if (role !== 'admin') {
    return <p className="rounded-xl bg-red-50 p-4 text-red-700">Akses khusus admin.</p>
  }

  const totalRestore = dataRestore
    ? koleksiRestore.reduce(
        (jumlah, nama) => jumlah + dataRestore.koleksi[nama].length,
        0,
      )
    : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-hijau-900">Backup & Restore Database</h1>
        <p className="mt-2 text-sm text-slate-600">
          Buat cadangan data atau pulihkan data dari file backup.
        </p>
      </div>

      <div className="rounded-xl border border-hijau-100 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">Backup Database</h2>
        <p className="mt-2 text-sm text-slate-600">
          Backup mencakup 10 koleksi database, kecuali template wajah.
          File disimpan dalam format JSON.
        </p>

        <button
          onClick={buatBackup}
          disabled={loading}
          className="mt-5 rounded-lg bg-hijau-900 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Sedang memproses...' : 'Unduh Backup Sekarang'}
        </button>
      </div>

      <div className="rounded-xl border border-hijau-100 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">Restore Database</h2>
        <p className="mt-2 text-sm text-slate-600">
          Pilih file backup JSON yang sebelumnya dibuat dari aplikasi ini.
        </p>

        <label className="relative mt-4 inline-flex cursor-pointer rounded-lg bg-hijau-900 px-5 py-3 font-semibold text-white">
          Pilih File Backup
          <input
            type="file"
            accept=".json,application/json"
            disabled={loading}
            onChange={(e) => pilihFile(e.target.files?.[0])}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        {dataRestore && (
          <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-800">
              File: {fileRestore?.name}
            </p>
            <p className="mt-1 text-slate-600">
              Total dokumen yang akan dipulihkan: {totalRestore}
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-600">
              {koleksiRestore.map((nama) => (
                <li key={nama}>
                  {nama}: {dataRestore.koleksi[nama].length} dokumen
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          onClick={pulihkanBackup}
          disabled={loading || !dataRestore}
          className="mt-5 rounded-lg bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Sedang memulihkan...' : 'Pulihkan Database Sekarang'}
        </button>
      </div>

      {pesan && (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          {pesan}
        </p>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Perhatian keamanan:</strong>
        <p className="mt-1">
          Simpan file backup di tempat pribadi yang aman. File ini dapat berisi
          data santri dan akun pengguna. Restore hanya memulihkan 7 koleksi
          data master. Data absensi, akun pengguna, log audit, dan template
          biometrik wajah tidak dipulihkan. Dokumen yang tidak ada di backup
          tidak dihapus. Dokumen dengan ID sama akan ditimpa.
        </p>
      </div>
    </div>
  )
}
