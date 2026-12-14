import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export const PageTitle = ({ title, desc, children }: { title: string; desc?: string; children?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold text-hijau-900">{title}</h1>
      {desc && <p className="text-sm text-slate-500">{desc}</p>}
    </div>
    <div className="flex gap-2">{children}</div>
  </div>
)

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-hijau-900">{title}</h2>
          <button onClick={onClose} aria-label="Tutup"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div><label className="label">{label}</label>{children}</div>
)

export const Stat = ({ label, value, tone = 'text-hijau-900' }: { label: string; value: string | number; tone?: string }) => (
  <div className="card">
    <p className="text-sm text-slate-500">{label}</p>
    <p className={`mt-1 font-display text-3xl font-bold ${tone}`}>{value}</p>
  </div>
)

const warna: Record<string, string> = {
  hadir: 'bg-green-100 text-green-800', terlambat: 'bg-amber-100 text-amber-800',
  izin: 'bg-blue-100 text-blue-800', sakit: 'bg-purple-100 text-purple-800', alfa: 'bg-red-100 text-red-800',
}
export const Badge = ({ status }: { status: string }) => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${warna[status] ?? 'bg-slate-100 text-slate-700'}`}>{status}</span>
)

export const Empty = ({ text }: { text: string }) => <p className="py-10 text-center text-sm text-slate-500">{text}</p>
