import { CheckCircle2, XCircle } from 'lucide-react'
import type { Santri } from '../types'

export interface Hasil { ok: boolean; pesan: string; santri?: Santri | null }

export default function ScanResult({ h }: { h: Hasil | null }) {
  if (!h) return <div className="card text-center text-sm text-slate-500">Menunggu scan…</div>
  return (
    <div className={`card flex items-center gap-4 ${h.ok ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`} role="status">
      {h.santri?.fotoUrl ? <img src={h.santri.fotoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
        : h.ok ? <CheckCircle2 className="text-green-600" size={40} /> : <XCircle className="text-red-600" size={40} />}
      <div>
        {h.santri && <p className="font-display text-lg font-bold text-hijau-900">{h.santri.nama}</p>}
        <p className={h.ok ? 'text-green-800' : 'text-red-700'}>{h.pesan}</p>
      </div>
    </div>
  )
}
