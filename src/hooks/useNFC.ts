import { useCallback, useEffect, useRef, useState } from 'react'

export const nfcDidukung = () => typeof window !== 'undefined' && 'NDEFReader' in window

/** Membaca UID kartu NFC lewat Web NFC (Chrome Android + HTTPS). */
export function useNFC(onUid: (uid: string) => void) {
  const [aktif, setAktif] = useState(false)
  const [error, setError] = useState('')
  const abort = useRef<AbortController | null>(null)
  const cb = useRef(onUid)
  cb.current = onUid

  const mulai = useCallback(async () => {
    setError('')
    if (!nfcDidukung()) { setError('Perangkat/browser ini tidak mendukung Web NFC. Gunakan Chrome di Android, atau pakai NFC reader USB (kolom di bawah).'); return }
    try {
      const reader = new (window as any).NDEFReader()
      abort.current = new AbortController()
      await reader.scan({ signal: abort.current.signal })
      setAktif(true)
      reader.onreading = (e: any) => cb.current(String(e.serialNumber).toUpperCase())
      reader.onreadingerror = () => setError('Kartu terdeteksi tetapi tidak bisa dibaca. Coba tempel lagi.')
    } catch (e: any) { setError(e?.message ?? 'Gagal mengaktifkan NFC.'); setAktif(false) }
  }, [])

  const henti = useCallback(() => { abort.current?.abort(); setAktif(false) }, [])
  useEffect(() => () => abort.current?.abort(), [])
  return { aktif, error, mulai, henti }
}
