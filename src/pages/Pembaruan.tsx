import { Sparkles, History } from 'lucide-react'
import { versiSaatIni, riwayatVersi } from '../data/riwayatVersi'

export default function Pembaruan() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Riwayat Pembaruan</h1>
        <p className="mt-1 text-sm text-gray-500">
          Informasi versi dan perubahan aplikasi Absensi Santri Digital.
        </p>
      </div>

      <div className="rounded-2xl bg-blue-600 p-5 text-white shadow">
        <div className="flex items-center gap-3">
          <Sparkles size={28} />
          <div>
            <p className="text-sm text-blue-100">Versi aplikasi saat ini</p>
            <p className="text-2xl font-bold">v{versiSaatIni}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {riwayatVersi.map((item) => (
          <div key={item.versi} className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <History className="mt-1 text-blue-600" size={22} />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold">{item.judul}</h2>
                  <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">
                    v{item.versi}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">{item.tanggal}</p>
                <p className="mt-4 text-sm font-semibold">Perubahan:</p>
                <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-gray-600">
                  {item.perubahan.map((perubahan, index) => (
                    <li key={index}>{perubahan}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
