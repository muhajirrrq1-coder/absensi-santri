import { limit, orderBy } from 'firebase/firestore'
import { Empty, PageTitle } from '../components/ui'
import { useCollection } from '../services/data'

export default function Audit() {
  const { items, loading } = useCollection<any>('audit_logs', [orderBy('waktu', 'desc'), limit(200)], 'audit')
  return (
    <>
      <PageTitle title="Riwayat aktivitas" desc="200 aktivitas terakhir admin dan petugas." />
      <div className="card overflow-x-auto p-0">
        {loading ? <Empty text="Memuat…" /> : items.length === 0 ? <Empty text="Belum ada aktivitas." /> : (
          <table className="w-full"><thead><tr><th className="th">Waktu</th><th className="th">Pengguna</th><th className="th">Aksi</th><th className="th">Detail</th></tr></thead>
            <tbody>{items.map((a) => (
              <tr key={a.id}><td className="td whitespace-nowrap">{a.waktu?.toDate?.().toLocaleString('id-ID') ?? '…'}</td><td className="td">{a.email}</td><td className="td">{a.aksi}</td><td className="td text-slate-500">{a.detail}</td></tr>
            ))}</tbody></table>
        )}
      </div>
    </>
  )
}
