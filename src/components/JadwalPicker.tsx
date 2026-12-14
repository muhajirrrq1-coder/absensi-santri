import { useEffect } from 'react'
import { useCollection } from '../services/data'
import type { Jadwal } from '../types'

export function useJadwalAktif(pilih: string, setPilih: (id: string) => void) {
  const { items } = useCollection<Jadwal>('jadwal_absensi')
  const aktif = items.filter((j) => j.aktif)
  useEffect(() => { if (!pilih && aktif[0]) setPilih(aktif[0].id) }, [aktif, pilih, setPilih])
  return aktif
}

export default function JadwalPicker({ value, onChange, list }: { value: string; onChange: (id: string) => void; list: Jadwal[] }) {
  return (
    <select className="input max-w-xs" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Kegiatan">
      {list.length === 0 && <option value="">Belum ada jadwal aktif</option>}
      {list.map((j) => <option key={j.id} value={j.id}>{j.nama} ({j.mulai}–{j.selesai})</option>)}
    </select>
  )
}
