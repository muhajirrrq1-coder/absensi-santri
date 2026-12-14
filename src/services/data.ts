import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, orderBy, query,
  serverTimestamp, setDoc, updateDoc, where, type QueryConstraint,
} from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { auth, db } from './firebase'
import type { Absensi, Jadwal, Santri, Status } from '../types'

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Daftar dokumen satu koleksi, selalu terbarui otomatis. `dep` = teks pengubah filter. */
export function useCollection<T>(name: string, constraints: QueryConstraint[] = [], dep = '') {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    const q = query(collection(db, name), ...constraints)
    return onSnapshot(q, (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T))
      setLoading(false)
    }, () => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, dep])
  return { items, loading }
}

export async function logAudit(aksi: string, detail = '') {
  const u = auth.currentUser
  if (!u) return
  await addDoc(collection(db, 'audit_logs'), {
    uid: u.uid, email: u.email, aksi, detail, waktu: serverTimestamp(),
  })
}

export async function saveDoc(name: string, id: string | null, data: Record<string, unknown>) {
  if (id) {
    await updateDoc(doc(db, name, id), data)
    await logAudit(`ubah ${name}`, id)
    return id
  }
  const ref = await addDoc(collection(db, name), data)
  await logAudit(`tambah ${name}`, ref.id)
  return ref.id
}

export async function removeDoc(name: string, id: string) {
  await deleteDoc(doc(db, name, id))
  await logAudit(`hapus ${name}`, id)
}

export function hitungStatus(j: Jadwal, now = new Date()): Status | 'ditolak' {
  const [h, m] = j.mulai.split(':').map(Number)
  const [h2, m2] = j.selesai.split(':').map(Number)
  const menit = now.getHours() * 60 + now.getMinutes()
  const mulai = h * 60 + m
  const selesai = h2 * 60 + m2
  if (menit < mulai || menit > selesai) return 'ditolak'
  return menit > mulai + (j.batasTerlambat || 0) ? 'terlambat' : 'hadir'
}

export type HasilAbsen =
  | { ok: true; status: Status }
  | { ok: false; alasan: 'ganda' | 'diluar-jadwal' | 'nonaktif' | 'error'; pesan: string }

/**
 * Mencatat absensi. ID dokumen = tanggal_jadwal_santri, jadi satu santri
 * hanya bisa punya SATU catatan per kegiatan per hari (anti-ganda).
 * Security Rules melarang ubah/hapus catatan oleh petugas.
 */
export async function catatAbsensi(
  s: Santri, j: Jadwal, metode: Absensi['metode'], statusPaksa?: Status,
): Promise<HasilAbsen> {
  if (!s.aktif) return { ok: false, alasan: 'nonaktif', pesan: 'Santri nonaktif.' }
  const status = statusPaksa ?? hitungStatus(j)
  if (status === 'ditolak') {
    return { ok: false, alasan: 'diluar-jadwal', pesan: `Di luar jam ${j.nama} (${j.mulai}–${j.selesai}).` }
  }
  const tanggal = todayKey()
  const id = `${tanggal}_${j.id}_${s.id}`
  const ref = doc(db, 'absensi', id)
  let tahap = 'memeriksa absensi sebelumnya'
  try {
    const sebelumnya = await getDoc(ref)
    if (sebelumnya.exists()) {
      return { ok: false, alasan: 'ganda', pesan: 'Santri sudah melakukan absensi untuk kegiatan ini.' }
    }
    tahap = 'menyimpan absensi baru'
    await setDoc(ref, {
      tanggal, santriId: s.id, nama: s.nama, nis: s.nis, kelasId: s.kelasId, kamarId: s.kamarId,
      jadwalId: j.id, jadwalNama: j.nama, status, metode,
      waktu: serverTimestamp(), petugas: auth.currentUser?.uid ?? '',
    })
    return { ok: true, status }
  } catch (e: any) {
    console.error('Gagal menyimpan absensi:', e);
    return {
      ok: false,
      alasan: 'error',
      pesan: e?.code === 'permission-denied'
        ? `Akses ditolak Firebase saat ${tahap} (${e?.code}).`
        : e?.message ?? 'Gagal menyimpan.'
    }
  }
}

export async function cariSantriByUid(uid: string): Promise<Santri | null> {
  const kartu = await getDocs(query(collection(db, 'nfc_cards'), where('uid', '==', uid), where('aktif', '==', true)))
  if (kartu.empty) return null
  const santriId = kartu.docs[0].data().santriId as string
  const s = await getDocs(query(collection(db, 'santri'), where('__name__', '==', santriId)))
  return s.empty ? null : ({ id: s.docs[0].id, ...s.docs[0].data() } as Santri)
}

export { orderBy, where }
