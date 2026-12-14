import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Empty, Field, Modal, PageTitle } from '../components/ui'
import { removeDoc, saveDoc, useCollection } from '../services/data'

export interface FieldDef { key: string; label: string; type: 'text' | 'time' | 'number' | 'check'; default?: any }
interface Props { koleksi: string; judul: string; desc: string; fields: FieldDef[] }

/** Halaman CRUD umum, dipakai untuk kelas, kamar, halaqah, dan jadwal. */
export default function Master({ koleksi, judul, desc, fields }: Props) {
  const { items, loading } = useCollection<any>(koleksi)
  const [edit, setEdit] = useState<any | null>(null)
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.default ?? (f.type === 'check' ? true : '')]))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const { id, ...data } = edit
    fields.forEach((f) => { if (f.type === 'number') data[f.key] = Number(data[f.key]) || 0 })
    await saveDoc(koleksi, id ?? null, data)
    setEdit(null)
  }
  const hapus = async (id: string) => { if (confirm('Hapus data ini?')) await removeDoc(koleksi, id) }

  return (
    <>
      <PageTitle title={judul} desc={desc}><button className="btn btn-gold" onClick={() => setEdit(blank())}><Plus size={16} /> Tambah</button></PageTitle>
      <div className="card overflow-x-auto p-0">
        {loading ? <Empty text="Memuat…" /> : items.length === 0 ? <Empty text="Belum ada data. Klik Tambah untuk memulai." /> : (
          <table className="w-full">
            <thead><tr>{fields.map((f) => <th key={f.key} className="th">{f.label}</th>)}<th className="th" /></tr></thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  {fields.map((f) => <td key={f.key} className="td">{f.type === 'check' ? (it[f.key] ? 'Aktif' : 'Nonaktif') : it[f.key]}</td>)}
                  <td className="td whitespace-nowrap text-right">
                    <button className="p-1 text-hijau-700" onClick={() => setEdit(it)} aria-label="Ubah"><Pencil size={16} /></button>
                    <button className="p-1 text-red-600" onClick={() => hapus(it.id)} aria-label="Hapus"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {edit && (
        <Modal title={edit.id ? `Ubah ${judul}` : `Tambah ${judul}`} onClose={() => setEdit(null)}>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <Field key={f.key} label={f.label}>
                {f.type === 'check'
                  ? <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit[f.key]} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.checked })} /> Aktif</label>
                  : <input className="input" type={f.type} required value={edit[f.key] ?? ''} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />}
              </Field>
            ))}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Batal</button>
              <button className="btn btn-primary">Simpan</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
