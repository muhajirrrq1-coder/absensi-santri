import { useMemo, useState, type FormEvent } from 'react'
import { doc, deleteDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { CreditCard, Pencil, Plus, ScanFace, Search, Trash2 } from 'lucide-react'
import { db, storage } from '../services/firebase'
import { logAudit, removeDoc, saveDoc, useCollection } from '../services/data'
import { Empty, Field, Modal, PageTitle } from '../components/ui'
import FaceEnroll from '../components/FaceEnroll'
import { nfcDidukung, useNFC } from '../hooks/useNFC'
import type { Ref, Santri as S } from '../types'

const kosong = (): Partial<S> => ({ jk: 'L', aktif: true, nfcUid: '', fotoUrl: '', wajahTerdaftar: false })

function NfcRegister({ s, onDone }: { s: S; onDone: () => void }) {
  const [uid, setUid] = useState(s.nfcUid || '')
  const [msg, setMsg] = useState('')
  const simpan = async (u: string) => {
    u = u.trim().toUpperCase()
    if (!u) return
    // Nonaktifkan kartu lama santri ini (penggantian kartu / kartu hilang)
    if (s.nfcUid && s.nfcUid !== u) await updateDoc(doc(db, 'nfc_cards', s.nfcUid.replace(/[^A-Z0-9]/g, '')), { aktif: false })
    await setDoc(doc(db, 'nfc_cards', u.replace(/[^A-Z0-9]/g, '')), { uid: u, santriId: s.id, aktif: true, didaftarkan: serverTimestamp() })
    await updateDoc(doc(db, 'santri', s.id), { nfcUid: u })
    await logAudit('daftar kartu NFC', `${s.id}:${u}`)
    setMsg('Kartu tersimpan.'); setTimeout(onDone, 700)
  }
  const nfc = useNFC((u) => { setUid(u); simpan(u) })
  const matikan = async () => {
    if (!s.nfcUid || !confirm('Nonaktifkan kartu ini (hilang)?')) return
    await updateDoc(doc(db, 'nfc_cards', s.nfcUid.replace(/[^A-Z0-9]/g, '')), { aktif: false })
    await updateDoc(doc(db, 'santri', s.id), { nfcUid: '' })
    await logAudit('nonaktifkan kartu NFC', s.id); onDone()
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Kartu saat ini: <b>{s.nfcUid || 'belum ada'}</b>. Hanya UID teknis yang disimpan, bukan data KTP/NIK.</p>
      {nfcDidukung() && <button className="btn btn-gold" onClick={nfc.aktif ? nfc.henti : nfc.mulai}>{nfc.aktif ? 'Menunggu kartu… (tempelkan)' : 'Aktifkan scan NFC'}</button>}
      {nfc.error && <p className="text-sm text-red-600">{nfc.error}</p>}
      <Field label="Atau ketik/scan UID (NFC reader USB)">
        <input className="input" value={uid} onChange={(e) => setUid(e.target.value)} placeholder="mis. 04:A1:B2:C3" onKeyDown={(e) => e.key === 'Enter' && simpan(uid)} />
      </Field>
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={() => simpan(uid)}>Simpan kartu</button>
        {s.nfcUid && <button className="btn btn-danger" onClick={matikan}>Kartu hilang</button>}
      </div>
      {msg && <p className="text-sm text-green-700">{msg}</p>}
    </div>
  )
}

export default function Santri() {
  const { items, loading } = useCollection<S>('santri')
  const { items: kelas } = useCollection<Ref>('kelas')
  const { items: kamar } = useCollection<Ref>('kamar')
  const { items: halaqah } = useCollection<Ref>('halaqah')
  const [cari, setCari] = useState('')
  const [edit, setEdit] = useState<Partial<S> | null>(null)
  const [foto, setFoto] = useState<File | null>(null)
  const [mode, setMode] = useState<{ t: 'wajah' | 'nfc'; s: S } | null>(null)
  const nm = (l: Ref[], id?: string) => l.find((x) => x.id === id)?.nama ?? '-'

  const hasil = useMemo(() => items.filter((s) => `${s.nama} ${s.nis}`.toLowerCase().includes(cari.toLowerCase())).sort((a, b) => a.nama.localeCompare(b.nama)), [items, cari])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const { id, ...data } = edit as S
    const sid = await saveDoc('santri', id ?? null, data)
    if (foto) {
      const r = ref(storage, `santri/${sid}.jpg`)
      await uploadBytes(r, foto)
      await updateDoc(doc(db, 'santri', sid), { fotoUrl: await getDownloadURL(r) })
    }
    setEdit(null); setFoto(null)
  }
  const hapus = async (s: S) => {
    if (!confirm(`Hapus ${s.nama}? Data wajah dan kartu ikut dihapus.`)) return
    await deleteDoc(doc(db, 'face_templates', s.id)).catch(() => {})
    if (s.nfcUid) await updateDoc(doc(db, 'nfc_cards', s.nfcUid.replace(/[^A-Z0-9]/g, '')), { aktif: false }).catch(() => {})
    await removeDoc('santri', s.id)
  }
  const set = (k: keyof S, v: any) => setEdit({ ...edit, [k]: v })
  const sel = (k: keyof S, l: Ref[]) => (
    <select className="input" required value={(edit?.[k] as string) ?? ''} onChange={(e) => set(k, e.target.value)}>
      <option value="">Pilih…</option>{l.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
    </select>
  )
  return (
    <>
      <PageTitle title="Data santri" desc="Tambah, ubah, cari, dan daftarkan wajah atau kartu NFC.">
        <button className="btn btn-gold" onClick={() => setEdit(kosong())}><Plus size={16} /> Tambah santri</button>
      </PageTitle>
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
        <input className="input pl-9" placeholder="Cari nama atau NIS" value={cari} onChange={(e) => setCari(e.target.value)} />
      </div>
      <div className="card overflow-x-auto p-0">
        {loading ? <Empty text="Memuat…" /> : hasil.length === 0 ? <Empty text="Belum ada santri." /> : (
          <table className="w-full">
            <thead><tr><th className="th">Santri</th><th className="th">NIS</th><th className="th">Kelas</th><th className="th">Kamar</th><th className="th">Wajah</th><th className="th">NFC</th><th className="th" /></tr></thead>
            <tbody>
              {hasil.map((s) => (
                <tr key={s.id}>
                  <td className="td"><div className="flex items-center gap-2">
                    <div className="h-8 w-8 overflow-hidden rounded-full bg-hijau-100">{s.fotoUrl && <img src={s.fotoUrl} alt="" className="h-full w-full object-cover" />}</div>
                    <span className={s.aktif ? '' : 'text-slate-400 line-through'}>{s.nama}</span></div></td>
                  <td className="td">{s.nis}</td><td className="td">{nm(kelas, s.kelasId)}</td><td className="td">{nm(kamar, s.kamarId)}</td>
                  <td className="td">{s.wajahTerdaftar ? 'Ya' : '-'}</td><td className="td">{s.nfcUid ? 'Ya' : '-'}</td>
                  <td className="td whitespace-nowrap text-right">
                    <button className="p-1 text-hijau-700" title="Daftarkan wajah" onClick={() => setMode({ t: 'wajah', s })}><ScanFace size={17} /></button>
                    <button className="p-1 text-hijau-700" title="Kartu NFC" onClick={() => setMode({ t: 'nfc', s })}><CreditCard size={17} /></button>
                    <button className="p-1 text-hijau-700" title="Ubah" onClick={() => setEdit(s)}><Pencil size={17} /></button>
                    <button className="p-1 text-red-600" title="Hapus" onClick={() => hapus(s)}><Trash2 size={17} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {edit && (
        <Modal title={edit.id ? 'Ubah santri' : 'Tambah santri'} onClose={() => setEdit(null)}>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <Field label="NIS"><input className="input" required value={edit.nis ?? ''} onChange={(e) => set('nis', e.target.value)} /></Field>
            <Field label="Nama lengkap"><input className="input" required value={edit.nama ?? ''} onChange={(e) => set('nama', e.target.value)} /></Field>
            <Field label="Jenis kelamin"><select className="input" value={edit.jk} onChange={(e) => set('jk', e.target.value)}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></Field>
            <Field label="Tempat lahir"><input className="input" value={edit.tempatLahir ?? ''} onChange={(e) => set('tempatLahir', e.target.value)} /></Field>
            <Field label="Tanggal lahir"><input type="date" className="input" value={edit.tglLahir ?? ''} onChange={(e) => set('tglLahir', e.target.value)} /></Field>
            <Field label="Alamat"><input className="input" value={edit.alamat ?? ''} onChange={(e) => set('alamat', e.target.value)} /></Field>
            <Field label="Nama wali"><input className="input" value={edit.wali ?? ''} onChange={(e) => set('wali', e.target.value)} /></Field>
            <Field label="Nomor HP wali"><input className="input" value={edit.hpWali ?? ''} onChange={(e) => set('hpWali', e.target.value)} /></Field>
            <Field label="Kelas">{sel('kelasId', kelas)}</Field>
            <Field label="Kamar">{sel('kamarId', kamar)}</Field>
            <Field label="Halaqah">{sel('halaqahId', halaqah)}</Field>
            <Field label="Foto santri"><input type="file" accept="image/*" className="input" onChange={(e) => setFoto(e.target.files?.[0] ?? null)} /></Field>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={!!edit.aktif} onChange={(e) => set('aktif', e.target.checked)} /> Santri aktif</label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Batal</button>
              <button className="btn btn-primary">Simpan</button>
            </div>
          </form>
        </Modal>
      )}
      {mode && (
        <Modal title={`${mode.t === 'wajah' ? 'Daftarkan wajah' : 'Kartu NFC'} — ${mode.s.nama}`} onClose={() => setMode(null)}>
          {mode.t === 'wajah' ? <FaceEnroll santriId={mode.s.id} onDone={() => setMode(null)} /> : <NfcRegister s={mode.s} onDone={() => setMode(null)} />}
        </Modal>
      )}
    </>
  )
}
